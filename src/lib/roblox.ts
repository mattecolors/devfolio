import type {
  RobloxUser,
  RobloxGame,
  RobloxGameStats,
  RobloxGameVotes,
  PortfolioProfile,
  PortfolioGame,
  ProfileTheme,
} from "@/types";
import { DEFAULT_THEME } from "@/types";
import { cacheGetOrSet } from "./cache";
import { getAccountAge } from "./utils";

const ROBLOX_HEADERS = {
  Accept: "application/json",
};

async function robloxFetch<T>(url: string): Promise<T> {
  const res = await fetch(url, {
    headers: ROBLOX_HEADERS,
    next: { revalidate: 1800 },
  });

  if (!res.ok) {
    throw new Error(`Roblox API error: ${res.status} ${url}`);
  }

  return res.json() as Promise<T>;
}

export async function getUserByUsername(
  username: string
): Promise<RobloxUser | null> {
  const { data } = await cacheGetOrSet(
    `user:username:${username.toLowerCase()}`,
    async () => {
      const res = await fetch(
        "https://users.roblox.com/v1/usernames/users",
        {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            usernames: [username],
            excludeBannedUsers: true,
          }),
        }
      );

      if (!res.ok) return null;

      const json = (await res.json()) as {
        data: { requestedUsername: string; id: number; name: string; displayName: string }[];
      };

      const match = json.data[0];
      if (!match) return null;

      return getUserById(match.id);
    }
  );
  return data;
}

export async function getUserById(userId: number): Promise<RobloxUser> {
  const { data } = await cacheGetOrSet(`user:id:${userId}`, () =>
    robloxFetch<RobloxUser>(`https://users.roblox.com/v1/users/${userId}`)
  );
  return data;
}

export async function getUserAvatar(userId: number): Promise<string> {
  const { data } = await cacheGetOrSet(`avatar:${userId}`, async () => {
    const res = await robloxFetch<{
      data: { targetId: number; imageUrl: string }[];
    }>(
      `https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${userId}&size=420x420&format=Png`
    );
    return res.data[0]?.imageUrl ?? "";
  });
  return data;
}

export async function getUserGames(userId: number): Promise<RobloxGame[]> {
  const { data } = await cacheGetOrSet(`games:user:${userId}`, async () => {
    const res = await robloxFetch<{ data: RobloxGame[] }>(
      `https://games.roblox.com/v2/users/${userId}/games?sortOrder=Asc&limit=50`
    );
    return res.data;
  });
  return data;
}

export async function getGameStats(
  universeIds: number[]
): Promise<RobloxGameStats[]> {
  if (universeIds.length === 0) return [];

  const ids = universeIds.join(",");
  const { data } = await cacheGetOrSet(`stats:${ids}`, async () => {
    const res = await robloxFetch<{ data: RobloxGameStats[] }>(
      `https://games.roblox.com/v1/games?universeIds=${ids}`
    );
    return res.data;
  });
  return data;
}

export async function getGameVotes(
  universeId: number
): Promise<RobloxGameVotes> {
  const { data } = await cacheGetOrSet(`votes:${universeId}`, async () => {
    try {
      return await robloxFetch<RobloxGameVotes>(
        `https://games.roblox.com/v1/games/${universeId}/votes`
      );
    } catch {
      return { upVotes: 0, downVotes: 0 };
    }
  });
  return data;
}

export async function getGameThumbnails(
  universeIds: number[]
): Promise<Record<number, string>> {
  if (universeIds.length === 0) return {};

  const ids = universeIds.join(",");
  const { data } = await cacheGetOrSet(`thumbs:${ids}`, async () => {
    const res = await robloxFetch<{
      data: { targetId: number; imageUrl: string }[];
    }>(
      `https://thumbnails.roblox.com/v1/games/icons?universeIds=${ids}&size=512x512&format=Png`
    );
    const map: Record<number, string> = {};
    for (const item of res.data) {
      map[item.targetId] = item.imageUrl;
    }
    return map;
  });
  return data;
}

async function buildPortfolioGames(
  games: RobloxGame[]
): Promise<PortfolioGame[]> {
  const universeIds = games.map((g) => g.id);
  const [stats, thumbnails] = await Promise.all([
    getGameStats(universeIds),
    getGameThumbnails(universeIds),
  ]);

  const statsMap = new Map(stats.map((s) => [s.id, s]));

  const portfolioGames: PortfolioGame[] = [];

  for (const game of games) {
    const stat = statsMap.get(game.id);
    const votes = await getGameVotes(game.id);

    portfolioGames.push({
      universeId: String(game.id),
      placeId: String(game.rootPlaceId),
      title: game.name,
      thumbnailUrl: thumbnails[game.id] ?? "",
      visits: stat?.visits ?? game.placeVisits ?? 0,
      likes: votes.upVotes,
      dislikes: votes.downVotes,
      concurrent: stat?.playing ?? 0,
      favorites: stat?.favoritedCount ?? 0,
      genre: stat?.genre ?? "All",
      verificationScore: 0,
      verificationStatus: "claimed",
      lastSynced: new Date().toISOString(),
    });
  }

  return portfolioGames.sort((a, b) => b.visits - a.visits);
}

export async function buildPortfolioProfile(
  username: string,
  theme?: Partial<ProfileTheme>
): Promise<PortfolioProfile | null> {
  const cacheKey = `portfolio:${username.toLowerCase()}`;

  try {
    const { data, cached } = await cacheGetOrSet(cacheKey, async () => {
      const user = await getUserByUsername(username);
      if (!user) return null;

      const [avatarUrl, games] = await Promise.all([
        getUserAvatar(user.id),
        getUserGames(user.id),
      ]);

      const portfolioGames = await buildPortfolioGames(games);

      const totalVisits = portfolioGames.reduce((sum, g) => sum + g.visits, 0);
      const livePlayers = portfolioGames.reduce(
        (sum, g) => sum + g.concurrent,
        0
      );
      const ratings = portfolioGames
        .map((g) => {
          const total = g.likes + g.dislikes;
          return total > 0 ? (g.likes / total) * 100 : 0;
        })
        .filter((r) => r > 0);
      const avgRating =
        ratings.length > 0
          ? Math.round(ratings.reduce((a, b) => a + b, 0) / ratings.length)
          : 0;

      const mergedTheme: ProfileTheme = {
        ...DEFAULT_THEME,
        ...theme,
        bio: theme?.bio ?? user.description ?? "",
        tagline: theme?.tagline ?? "",
      };

      const profile: PortfolioProfile = {
        robloxId: String(user.id),
        robloxUsername: user.name,
        displayName: user.displayName,
        avatarUrl,
        bio: mergedTheme.bio,
        tagline: mergedTheme.tagline,
        accountAge: getAccountAge(user.created),
        accountCreated: user.created,
        theme: mergedTheme,
        games: portfolioGames,
        stats: {
          totalVisits,
          totalGames: portfolioGames.length,
          avgRating,
          livePlayers,
        },
        lastUpdated: new Date().toISOString(),
        cached: false,
      };

      return profile;
    });

    if (!data) return null;
    return { ...data, cached };
  } catch (error) {
    console.error("Failed to build portfolio:", error);
    return null;
  }
}
