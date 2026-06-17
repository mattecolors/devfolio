import { prisma } from "@/lib/prisma";
import { cacheGet, cacheSet } from "@/lib/cache";
import {
  fetchPortfolioGamesForUser,
  invalidateUserGameCache,
} from "@/lib/roblox";
import type { PortfolioGame } from "@/types";
import { mapGenre } from "@/lib/genres";

const SYNC_COOLDOWN_SEC = 600;

export async function canSync(userId: string): Promise<boolean> {
  const locked = await cacheGet<number>(`sync:lock:${userId}`);
  return locked === null;
}

export async function setSyncLock(userId: string): Promise<void> {
  await cacheSet(`sync:lock:${userId}`, Date.now(), SYNC_COOLDOWN_SEC);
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
    verificationScore: game.verificationScore,
    verificationStatus:
      game.verificationStatus === "verified" ? "verified" : "pending",
    isPrivate: game.isPrivate,
    isVisible: true,
    sortOrder,
    userId,
    lastSynced: new Date(),
  };
}

export async function syncGamesFromRoblox(
  userId: string,
  robloxId: string,
  robloxUsername?: string
) {
  const can = await canSync(userId);
  if (!can) {
    throw new Error("RATE_LIMITED");
  }

  await invalidateUserGameCache(parseInt(robloxId, 10), robloxUsername);

  const portfolioGames = await fetchPortfolioGamesForUser(
    parseInt(robloxId, 10),
    robloxUsername
  );
  const existing = await prisma.game.findMany({
    where: { userId },
    select: { universeId: true, sortOrder: true, isVisible: true },
  });

  const existingMap = new Map(existing.map((g) => [g.universeId, g]));
  let maxOrder =
    existing.reduce((max, g) => Math.max(max, g.sortOrder), -1) + 1;

  let created = 0;
  let updated = 0;

  for (const game of portfolioGames) {
    const prev = existingMap.get(game.universeId);
    if (prev) {
      await prisma.game.update({
        where: {
          userId_universeId: { userId, universeId: game.universeId },
        },
        data: {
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
          isPrivate: game.isPrivate,
          lastSynced: new Date(),
        },
      });
      updated++;
    } else {
      await prisma.game.create({
        data: portfolioToDbGame(game, userId, maxOrder++),
      });
      created++;
    }
  }

  await setSyncLock(userId);

  const totalVisits = portfolioGames.reduce((s, g) => s + g.visits, 0);

  return {
    gamesUpdated: updated,
    gamesCreated: created,
    totalGames: portfolioGames.length,
    totalVisits,
  };
}

export async function addGameByPlaceId(
  userId: string,
  placeId: string
): Promise<{ created: boolean; gameId: string }> {
  const universeRes = await fetch(
    `https://apis.roblox.com/universes/v1/places/${placeId}/universe`,
    { headers: { Accept: "application/json" } }
  );
  if (!universeRes.ok) throw new Error("PLACE_NOT_FOUND");

  const { universeId } = (await universeRes.json()) as { universeId: number };

  const [gameRes, thumbRes, votesRes] = await Promise.all([
    fetch(
      `https://games.roblox.com/v1/games?universeIds=${universeId}`,
      { headers: { Accept: "application/json" } }
    ),
    fetch(
      `https://thumbnails.roblox.com/v1/games/icons?universeIds=${universeId}&size=512x512&format=Png`,
      { headers: { Accept: "application/json" } }
    ),
    fetch(
      `https://games.roblox.com/v1/games/${universeId}/votes`,
      { headers: { Accept: "application/json" } }
    ),
  ]);

  if (!gameRes.ok) throw new Error("GAME_NOT_FOUND");

  const gameData = (await gameRes.json()) as {
    data?: {
      id: number;
      rootPlaceId?: number;
      name: string;
      visits?: number;
      playing?: number;
      favoritedCount?: number;
      genre?: string;
    }[];
  };
  const game = gameData.data?.[0];
  if (!game) throw new Error("GAME_NOT_FOUND");

  const thumbJson = thumbRes.ok
    ? ((await thumbRes.json()) as {
        data?: { imageUrl?: string }[];
      })
    : { data: [] };
  const votes = votesRes.ok
    ? ((await votesRes.json()) as { upVotes: number; downVotes: number })
    : { upVotes: 0, downVotes: 0 };

  const maxOrder = await prisma.game.aggregate({
    where: { userId },
    _max: { sortOrder: true },
  });

  const existing = await prisma.game.findUnique({
    where: {
      userId_universeId: {
        userId,
        universeId: String(universeId),
      },
    },
  });

  if (existing) throw new Error("ALREADY_EXISTS");

  const created = await prisma.game.create({
    data: {
      universeId: String(universeId),
      placeId: String(game.rootPlaceId ?? placeId),
      title: game.name,
      thumbnailUrl: thumbJson.data?.[0]?.imageUrl ?? null,
      visits: BigInt(game.visits ?? 0),
      likes: votes.upVotes,
      dislikes: votes.downVotes,
      concurrent: game.playing ?? 0,
      favorites: game.favoritedCount ?? 0,
      genre: mapGenre(game.genre),
      userId,
      sortOrder: (maxOrder._max.sortOrder ?? -1) + 1,
      lastSynced: new Date(),
    },
  });

  return { created: true, gameId: created.id };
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
