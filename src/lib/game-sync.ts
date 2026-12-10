import { prisma } from "@/lib/prisma";
import { cacheGet, cacheSet } from "@/lib/cache";
import {
  fetchCompletePortfolioGames,
} from "@/lib/portfolio-chunk-sync";
import {
  invalidateUserGameCache,
} from "@/lib/roblox";
import type { PortfolioGame } from "@/types";

const SYNC_COOLDOWN_SEC = 600;

export async function canSync(userId: string): Promise<boolean> {
  const locked = await cacheGet<number>(`sync:lock:${userId}`);
  return locked === null;
}

export async function setSyncLock(userId: string): Promise<void> {
  await cacheSet(`sync:lock:${userId}`, Date.now(), SYNC_COOLDOWN_SEC);
}

/** Roblox's creation date for the game, so "Newest"/"Oldest" sort by release, not by sync time. */
function robloxCreatedAt(game: PortfolioGame): Date | undefined {
  if (!game.createdAt) return undefined;
  const d = new Date(game.createdAt);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

function portfolioToDbGame(
  game: PortfolioGame,
  userId: string,
  sortOrder: number
) {
  return {
    universeId: game.universeId,
    placeId: game.placeId,
    title: game.title,
    thumbnailUrl: game.thumbnailUrl || null,
    visits: BigInt(game.visits),
    likes: game.likes,
    dislikes: game.dislikes,
    concurrent: game.concurrent,
    favorites: game.favorites,
    genre: game.genre,
    isGroupGame: game.isGroupGame,
    groupName: game.groupName ?? null,
    groupId: game.groupId ?? null,
    verificationScore: game.verificationScore,
    verificationStatus:
      game.verificationStatus === "verified" ? "verified" : "pending",
    isPrivate: game.isPrivate,
    isVisible: true,
    sortOrder,
    userId,
    lastSynced: new Date(),
    ...(robloxCreatedAt(game) ? { createdAt: robloxCreatedAt(game) } : {}),
  };
}

export async function syncGamesFromRoblox(
  userId: string,
  robloxId: string,
  robloxUsername?: string,
  options?: { force?: boolean }
) {
  if (!options?.force) {
    const can = await canSync(userId);
    if (!can) {
      throw new Error("RATE_LIMITED");
    }
  }

  await invalidateUserGameCache(parseInt(robloxId, 10), robloxUsername);

  let portfolioGames: PortfolioGame[];
  try {
    if (!robloxUsername) {
      throw new Error("robloxUsername is required for portfolio sync");
    }
    portfolioGames = await fetchCompletePortfolioGames(robloxUsername);
  } catch (err) {
    console.error(
      `[game-sync] fetchCompletePortfolioGames failed username=${robloxUsername}:`,
      err
    );
    throw err;
  }

  console.log(
    "FINAL GAME COUNT:",
    portfolioGames.length,
    "FINAL VISIT SUM:",
    portfolioGames.reduce((sum, g) => sum + Number(g.visits), 0)
  );

  const fetchedIds = new Set(portfolioGames.map((g) => g.universeId));

  console.log(
    "About to write to DB:",
    portfolioGames.length,
    portfolioGames.reduce((sum, g) => sum + g.visits, 0)
  );

  const syncStats = await prisma.$transaction(async (tx) => {
    const existing = await tx.game.findMany({
      where: { userId },
      select: { id: true, universeId: true, isVisible: true, sortOrder: true },
    });
    const byUniverse = new Map(existing.map((g) => [g.universeId, g]));

    let gamesCreated = 0;
    let gamesUpdated = 0;

    for (let i = 0; i < portfolioGames.length; i++) {
      const portfolioGame = portfolioGames[i];
      const prev = byUniverse.get(portfolioGame.universeId);
      const data = portfolioToDbGame(
        portfolioGame,
        userId,
        prev?.sortOrder ?? i
      );

      if (prev) {
        gamesUpdated++;
        await tx.game.update({
          where: { id: prev.id },
          data: {
            placeId: data.placeId,
            title: data.title,
            thumbnailUrl: data.thumbnailUrl,
            visits: data.visits,
            likes: data.likes,
            dislikes: data.dislikes,
            concurrent: data.concurrent,
            favorites: data.favorites,
            genre: data.genre,
            isGroupGame: data.isGroupGame,
            groupName: data.groupName,
            groupId: data.groupId,
            isPrivate: data.isPrivate,
            lastSynced: data.lastSynced,
            ...(data.createdAt ? { createdAt: data.createdAt } : {}),
            isVisible: prev.isVisible,
            sortOrder: prev.sortOrder,
          },
        });
      } else {
        gamesCreated++;
        await tx.game.create({ data });
      }
    }

    const staleIds = existing
      .filter((g) => !fetchedIds.has(g.universeId))
      .map((g) => g.id);
    const gamesRemoved = staleIds.length;
    if (staleIds.length > 0) {
      await tx.game.deleteMany({ where: { id: { in: staleIds } } });
    }

    return { gamesCreated, gamesUpdated, gamesRemoved };
  }).catch((err) => {
    console.error(
      `[game-sync] DB write failed userId=${userId} games=${portfolioGames.length}:`,
      err
    );
    throw err;
  });

  await setSyncLock(userId);

  await prisma.user.update({
    where: { id: userId },
    data: { lastSyncedAt: new Date() },
  });

  await prisma.syncLog.create({ data: { userId } });

  const totalVisits = portfolioGames.reduce((s, g) => s + g.visits, 0);

  return {
    gamesUpdated: syncStats.gamesUpdated,
    gamesCreated: syncStats.gamesCreated,
    gamesRemoved: syncStats.gamesRemoved,
    totalGames: portfolioGames.length,
    totalVisits,
    fetchedUniverseIds: [...fetchedIds],
  };
}

export function serializeGame(game: {
  id: string;
  universeId: string;
  placeId: string;
  title: string;
  thumbnailUrl: string | null;
  visits: bigint;
  likes: number;
  dislikes: number;
  concurrent: number;
  favorites: number;
  genre: string | null;
  isGroupGame: boolean;
  groupName: string | null;
  verificationScore: number;
  verificationStatus: string;
  verificationReason: string | null;
  isVisible: boolean;
  isPrivate: boolean;
  sortOrder: number;
  lastSynced: Date;
}) {
  return {
    ...game,
    visits: Number(game.visits),
    lastSynced: game.lastSynced.toISOString(),
  };
}
