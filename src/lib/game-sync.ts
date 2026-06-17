import { prisma } from "@/lib/prisma";
import { cacheGet, cacheSet } from "@/lib/cache";
import {
  fetchCompletePortfolioGames,
} from "@/lib/portfolio-chunk-sync";
import {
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

  await prisma.$transaction(async (tx) => {
    await tx.game.deleteMany({ where: { userId } });

    for (let i = 0; i < portfolioGames.length; i++) {
      await tx.game.create({
        data: portfolioToDbGame(portfolioGames[i], userId, i),
      });
    }
  }).catch((err) => {
    console.error(
      `[game-sync] DB write failed userId=${userId} games=${portfolioGames.length}:`,
      err
    );
    throw err;
  });

  await setSyncLock(userId);

  const totalVisits = portfolioGames.reduce((s, g) => s + g.visits, 0);

  return {
    gamesUpdated: 0,
    gamesCreated: portfolioGames.length,
    gamesRemoved: 0,
    totalGames: portfolioGames.length,
    totalVisits,
    fetchedUniverseIds: [...fetchedIds],
  };
}

export async function addGameByPlaceId(
  userId: string,
  placeId: string
): Promise<{ created: boolean; gameId: string }> {
  const universeRes = await fetch(
    `https://apis.roblox.com/universes/v1/places/${placeId}/universe`,
    { headers: { Accept: "application/json" }, cache: "no-store" }
  );
  if (!universeRes.ok) throw new Error("PLACE_NOT_FOUND");

  const { universeId } = (await universeRes.json()) as { universeId: number };

  const [gameRes, thumbRes, votesRes] = await Promise.all([
    fetch(
      `https://games.roblox.com/v1/games?universeIds=${universeId}`,
      { headers: { Accept: "application/json" }, cache: "no-store" }
    ),
    fetch(
      `https://thumbnails.roblox.com/v1/games/icons?universeIds=${universeId}&size=512x512&format=Png`,
      { headers: { Accept: "application/json" }, cache: "no-store" }
    ),
    fetch(
      `https://games.roblox.com/v1/games/${universeId}/votes`,
      { headers: { Accept: "application/json" }, cache: "no-store" }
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
