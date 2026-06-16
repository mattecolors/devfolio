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
import { cacheGet, cacheGetOrSet } from "./cache";
import { getAccountAge, getMemberSinceYear } from "./utils";
import { mapGenre } from "./genres";
import { isDeveloperRole } from "./group-roles";

const ROBLOX_HEADERS = {
  Accept: "application/json",
};

interface GroupRoleEntry {
  group: { id: number; name: string };
  role: { id: number; name: string; rank: number };
}

interface GameSource {
  game: RobloxGame;
  isGroupGame: boolean;
  groupName?: string;
}

interface GamesPageResponse {
  data: RobloxGame[];
  nextPageCursor?: string | null;
}

function normalizeRobloxGame(raw: RobloxGame): RobloxGame {
  const rootPlaceId = raw.rootPlaceId ?? raw.rootPlace?.id ?? 0;
  return { ...raw, rootPlaceId };
}

async function robloxFetch<T>(url: string): Promise<T> {
  const res = await fetch(url, {
    headers: ROBLOX_HEADERS,
    next: { revalidate: 1800 },
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Roblox API error: ${res.status} ${url} — ${body.slice(0, 200)}`);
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

      if (!res.ok) {
        console.error(`[roblox] username lookup failed: ${res.status}`);
        return null;
      }

      const json = (await res.json()) as {
        data: {
          requestedUsername: string;
          id: number;
          name: string;
          displayName: string;
        }[];
      };

      const match = json.data[0];
      if (!match) {
        console.error(`[roblox] no user found for: ${username}`);
        return null;
      }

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
    try {
      const res = await robloxFetch<{
        data: { targetId: number; imageUrl: string; state?: string }[];
      }>(
        `https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${userId}&size=420x420&format=Png&isCircular=false`
      );
      const entry = res.data[0];
      if (entry?.imageUrl && entry.state !== "Blocked") {
        return entry.imageUrl;
      }
    } catch (err) {
      console.error(`[roblox] avatar fetch failed for ${userId}:`, err);
    }
    return "";
  });
  return data;
}

async function fetchUserGamesPage(
  userId: number,
  accessFilter?: number,
  cursor?: string
): Promise<GamesPageResponse> {
  const params = new URLSearchParams({
    sortOrder: "Asc",
    limit: "50",
  });
  if (accessFilter !== undefined) {
    params.set("accessFilter", String(accessFilter));
  }
  if (cursor) {
    params.set("cursor", cursor);
  }

  const url = `https://games.roblox.com/v2/users/${userId}/games?${params}`;
  const res = await robloxFetch<GamesPageResponse>(url);
  return {
    ...res,
    data: (res.data ?? []).map(normalizeRobloxGame),
  };
}

export async function getUserGames(userId: number): Promise<RobloxGame[]> {
  const { data } = await cacheGetOrSet(`games:user:v3:${userId}`, async () => {
    const allGames: RobloxGame[] = [];
    const seen = new Set<number>();

    async function paginate(accessFilter?: number) {
      let cursor: string | undefined;
      let pages = 0;
      do {
        const page = await fetchUserGamesPage(userId, accessFilter, cursor);
        for (const game of page.data) {
          if (!seen.has(game.id)) {
            seen.add(game.id);
            allGames.push(game);
          }
        }
        cursor = page.nextPageCursor ?? undefined;
        pages++;
      } while (cursor && pages < 5);
    }

    try {
      await paginate(2);
    } catch (err) {
      console.error(`[roblox] user games accessFilter=2 failed for ${userId}:`, err);
      try {
        await paginate();
      } catch (err2) {
        console.error(`[roblox] user games no filter failed for ${userId}:`, err2);
      }
    }

    console.log(`[roblox] fetched ${allGames.length} user games for ${userId}`);
    return allGames;
  });
  return data;
}

export async function getUserGroupRoles(
  userId: number
): Promise<GroupRoleEntry[]> {
  const { data } = await cacheGetOrSet(`groups:roles:${userId}`, async () => {
    try {
      const res = await robloxFetch<{ data: GroupRoleEntry[] }>(
        `https://groups.roblox.com/v1/users/${userId}/groups/roles`
      );
      return res.data ?? [];
    } catch (err) {
      console.error(`[roblox] group roles failed for ${userId}:`, err);
      return [];
    }
  });
  return data;
}

export async function getGroupGames(groupId: number): Promise<RobloxGame[]> {
  const { data } = await cacheGetOrSet(`games:group:v2:${groupId}`, async () => {
    const res = await robloxFetch<{ data: RobloxGame[] }>(
      `https://games.roblox.com/v2/groups/${groupId}/gamesV2?accessFilter=Public&limit=50`
    );
    return (res.data ?? []).map(normalizeRobloxGame);
  });
  return data;
}

async function getAllGameSources(userId: number): Promise<GameSource[]> {
  const [userGames, groupRoles] = await Promise.all([
    getUserGames(userId),
    getUserGroupRoles(userId),
  ]);

  const sources: GameSource[] = userGames.map((game) => ({
    game,
    isGroupGame: false,
  }));

  const seenIds = new Set(userGames.map((g) => g.id));
  const devGroups = groupRoles.filter((entry) =>
    isDeveloperRole(entry.role.name, entry.role.rank)
  );

  for (const entry of devGroups) {
    try {
      const groupGames = await getGroupGames(entry.group.id);
      for (const game of groupGames) {
        if (!seenIds.has(game.id)) {
          seenIds.add(game.id);
          sources.push({
            game,
            isGroupGame: true,
            groupName: entry.group.name,
          });
        }
      }
    } catch (err) {
      console.error(`[roblox] group games failed for ${entry.group.id}:`, err);
    }
  }

  console.log(`[roblox] total game sources for ${userId}: ${sources.length}`);
  return sources;
}

export async function getGameStats(
  universeIds: number[]
): Promise<RobloxGameStats[]> {
  if (universeIds.length === 0) return [];

  const allStats: RobloxGameStats[] = [];
  const chunkSize = 50;

  for (let i = 0; i < universeIds.length; i += chunkSize) {
    const chunk = universeIds.slice(i, i + chunkSize);
    const ids = chunk.join(",");
    const { data } = await cacheGetOrSet(`stats:${ids}`, async () => {
      const res = await robloxFetch<{ data: RobloxGameStats[] }>(
        `https://games.roblox.com/v1/games?universeIds=${ids}`
      );
      return res.data ?? [];
    });
    allStats.push(...data);
  }

  return allStats;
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

  const map: Record<number, string> = {};
  const chunkSize = 50;

  for (let i = 0; i < universeIds.length; i += chunkSize) {
    const chunk = universeIds.slice(i, i + chunkSize);
    const ids = chunk.join(",");
    const { data } = await cacheGetOrSet(`thumbs:${ids}`, async () => {
      const res = await robloxFetch<{
        data: { targetId: number; imageUrl: string; state?: string }[];
      }>(
        `https://thumbnails.roblox.com/v1/games/icons?universeIds=${ids}&size=512x512&format=Png`
      );
      const chunkMap: Record<number, string> = {};
      for (const item of res.data ?? []) {
        if (item.imageUrl && item.state !== "Blocked") {
          chunkMap[item.targetId] = item.imageUrl;
        }
      }
      return chunkMap;
    });
    Object.assign(map, data);
  }

  return map;
}

function isSoloCreator(game: RobloxGame, userId: number): boolean {
  return game.creator?.type === "User" && game.creator.id === userId;
}

async function buildPortfolioGames(
  sources: GameSource[],
  userId: number
): Promise<PortfolioGame[]> {
  if (sources.length === 0) return [];

  const games = sources.map((s) => s.game);
  const universeIds = games.map((g) => g.id);

  const [stats, thumbnails, votesList] = await Promise.all([
    getGameStats(universeIds),
    getGameThumbnails(universeIds),
    Promise.all(games.map((g) => getGameVotes(g.id))),
  ]);

  const statsMap = new Map(stats.map((s) => [s.id, s]));

  const portfolioGames: PortfolioGame[] = sources.map((source, i) => {
    const game = source.game;
    const stat = statsMap.get(game.id);
    const votes = votesList[i];
    const thumbnailUrl = thumbnails[game.id] ?? "";
    const visits = stat?.visits ?? game.placeVisits ?? 0;
    const isPrivate = visits === 0 && !thumbnailUrl;
    const solo = isSoloCreator(game, userId);

    return {
      universeId: String(game.id),
      placeId: String(game.rootPlaceId),
      title: game.name,
      thumbnailUrl,
      visits,
      likes: votes.upVotes,
      dislikes: votes.downVotes,
      concurrent: stat?.playing ?? 0,
      favorites: stat?.favoritedCount ?? 0,
      genre: mapGenre(stat?.genre),
      verificationScore: solo ? 85 : 0,
      verificationStatus: solo ? "verified" as const : "unverified" as const,
      isGroupGame: source.isGroupGame,
      groupName: source.groupName,
      isPrivate,
      isSolo: solo && !source.isGroupGame,
      createdAt: game.created,
      lastSynced: new Date().toISOString(),
    };
  });

  return portfolioGames.sort((a, b) => b.visits - a.visits);
}

function buildStats(games: PortfolioGame[]) {
  const totalVisits = games.reduce((sum, g) => sum + g.visits, 0);
  const livePlayers = games.reduce((sum, g) => sum + g.concurrent, 0);
  const ratings = games
    .map((g) => {
      const total = g.likes + g.dislikes;
      return total > 0 ? (g.likes / total) * 100 : 0;
    })
    .filter((r) => r > 0);
  const avgRating =
    ratings.length > 0
      ? Math.round(ratings.reduce((a, b) => a + b, 0) / ratings.length)
      : 0;

  return {
    totalVisits,
    totalGames: games.length,
    avgRating,
    livePlayers,
  };
}

async function fetchFreshProfile(
  username: string,
  theme?: Partial<ProfileTheme>
): Promise<PortfolioProfile | null> {
  const user = await getUserByUsername(username);
  if (!user) return null;

  const [avatarUrl, sources] = await Promise.all([
    getUserAvatar(user.id),
    getAllGameSources(user.id),
  ]);

  const portfolioGames = await buildPortfolioGames(sources, user.id);
  console.log(
    `[roblox] profile ${username}: ${portfolioGames.length} games built`
  );

  const mergedTheme: ProfileTheme = {
    ...DEFAULT_THEME,
    ...theme,
    bio: theme?.bio ?? user.description ?? "",
    tagline: theme?.tagline ?? "",
    includeGroupGames: theme?.includeGroupGames ?? true,
  };

  return {
    robloxId: String(user.id),
    robloxUsername: user.name,
    displayName: user.displayName,
    avatarUrl,
    bio: mergedTheme.bio,
    tagline: mergedTheme.tagline,
    accountAge: getAccountAge(user.created),
    accountCreated: user.created,
    memberSinceYear: getMemberSinceYear(user.created),
    theme: mergedTheme,
    games: portfolioGames,
    stats: buildStats(portfolioGames),
    lastUpdated: new Date().toISOString(),
    cached: false,
    apiError: false,
  };
}

export async function fetchPortfolioGamesForUser(
  userId: number
): Promise<PortfolioGame[]> {
  const sources = await getAllGameSources(userId);
  return buildPortfolioGames(sources, userId);
}

export async function buildPortfolioProfile(
  username: string,
  theme?: Partial<ProfileTheme>
): Promise<PortfolioProfile | null> {
  const cacheKey = `portfolio:v3:${username.toLowerCase()}`;

  try {
    const { data, cached } = await cacheGetOrSet(cacheKey, () =>
      fetchFreshProfile(username, theme)
    );

    if (!data) return null;
    return { ...data, cached };
  } catch (error) {
    console.error(`[roblox] Failed to build portfolio for ${username}:`, error);

    const stale = await cacheGet<PortfolioProfile>(cacheKey);
    if (stale) {
      return {
        ...stale,
        cached: true,
        apiError: true,
      };
    }

    return null;
  }
}
