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
import { cacheGet, cacheGetOrSet, cacheDelete, cacheSet } from "./cache";
import { getAccountAge, getMemberSinceYear } from "./utils";
import { mapGenre } from "./genres";
import {
  assessGroupRoleTrust,
  isDeveloperRole,
  type RoleTrustAssessment,
} from "./group-roles";
import {
  buildPortfolioStats,
  resolveGameVisits,
} from "./visit-stats";

const ROBLOX_HEADERS = {
  Accept: "application/json",
};

const MAX_GAME_PAGES = 100;

interface GroupRoleEntry {
  group: { id: number; name: string };
  role: { id: number; name: string; rank: number };
}

interface GameSource {
  game: RobloxGame;
  isGroupGame: boolean;
  groupName?: string;
  groupId?: number;
  roleName?: string;
  roleRank?: number;
  roleTrust?: RoleTrustAssessment;
  groupOwnerId?: number;
  groupMemberCount?: number;
}

interface GroupInfo {
  id: number;
  name: string;
  memberCount: number;
  owner: { userId: number; username?: string };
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
  const { data } = await cacheGetOrSet(`games:user:v5:${userId}`, async () => {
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
      } while (cursor && pages < MAX_GAME_PAGES);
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

export async function getGroupInfo(groupId: number): Promise<GroupInfo | null> {
  const { data } = await cacheGetOrSet(`group:info:${groupId}`, async () => {
    try {
      const res = await robloxFetch<{
        id: number;
        name: string;
        memberCount: number;
        owner: { userId: number; username?: string };
      }>(`https://groups.roblox.com/v1/groups/${groupId}`);
      return {
        id: res.id,
        name: res.name,
        memberCount: res.memberCount,
        owner: res.owner,
      };
    } catch (err) {
      console.error(`[roblox] group info failed for ${groupId}:`, err);
      return null;
    }
  });
  return data;
}

export async function getGroupGames(groupId: number): Promise<RobloxGame[]> {
  const { data } = await cacheGetOrSet(`games:group:v4:${groupId}`, async () => {
    const allGames: RobloxGame[] = [];
    let cursor: string | undefined;
    let pages = 0;

    do {
      const params = new URLSearchParams({
        accessFilter: "Public",
        limit: "50",
      });
      if (cursor) params.set("cursor", cursor);

      const res = await robloxFetch<GamesPageResponse>(
        `https://games.roblox.com/v2/groups/${groupId}/gamesV2?${params}`
      );
      allGames.push(...(res.data ?? []).map(normalizeRobloxGame));
      cursor = res.nextPageCursor ?? undefined;
      pages++;
    } while (cursor && pages < MAX_GAME_PAGES);

    return allGames;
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

  const groupSources = await Promise.all(
    devGroups.map(async (entry) => {
      try {
        const [groupGames, groupInfo] = await Promise.all([
          getGroupGames(entry.group.id),
          getGroupInfo(entry.group.id),
        ]);

        const ownerId = groupInfo?.owner.userId ?? 0;
        const roleTrust = groupInfo
          ? assessGroupRoleTrust({
              roleName: entry.role.name,
              roleRank: entry.role.rank,
              userId,
              groupOwnerId: ownerId,
            })
          : undefined;

        if (roleTrust && !roleTrust.includeInVerification) {
          console.warn(
            `[roblox] group ${entry.group.name} role flagged (${roleTrust.trustLevel}) — games still included, verification downgraded`
          );
        }

        return groupGames.map((game) => ({
          game,
          isGroupGame: true as const,
          groupName: entry.group.name,
          groupId: entry.group.id,
          roleName: entry.role.name,
          roleRank: entry.role.rank,
          roleTrust,
          groupOwnerId: ownerId,
          groupMemberCount: groupInfo?.memberCount,
        }));
      } catch (err) {
        console.error(`[roblox] group games failed for ${entry.group.id}:`, err);
        return [] as GameSource[];
      }
    })
  );

  for (const batch of groupSources) {
    for (const source of batch) {
      if (!seenIds.has(source.game.id)) {
        seenIds.add(source.game.id);
        sources.push(source);
      }
    }
  }

  console.log(`[roblox] total game sources for ${userId}: ${sources.length}`);
  return sources;
}

async function fetchGameStatsChunk(
  universeIds: number[]
): Promise<RobloxGameStats[]> {
  if (universeIds.length === 0) return [];

  const ids = universeIds.join(",");
  const res = await robloxFetch<{ data: RobloxGameStats[] }>(
    `https://games.roblox.com/v1/games?universeIds=${ids}`
  );
  const stats = res.data ?? [];

  if (stats.length < universeIds.length) {
    const returned = new Set(stats.map((s) => s.id));
    const missing = universeIds.filter((id) => !returned.has(id));
    console.warn(
      `[roblox] stats batch returned ${stats.length}/${universeIds.length}; refetching ${missing.length} individually`
    );

    const recovered = await Promise.all(
      missing.map(async (id) => {
        try {
          const single = await robloxFetch<{ data: RobloxGameStats[] }>(
            `https://games.roblox.com/v1/games?universeIds=${id}`
          );
          return single.data?.[0] ?? null;
        } catch {
          return null;
        }
      })
    );

    for (const stat of recovered) {
      if (stat) stats.push(stat);
    }
  }

  return stats;
}

export async function getGameStats(
  universeIds: number[]
): Promise<RobloxGameStats[]> {
  if (universeIds.length === 0) return [];

  const allStats: RobloxGameStats[] = [];
  const seen = new Set<number>();
  const chunkSize = 50;

  for (let i = 0; i < universeIds.length; i += chunkSize) {
    const chunk = universeIds.slice(i, i + chunkSize);
    const sortedKey = [...chunk].sort((a, b) => a - b).join(",");
    const { data } = await cacheGetOrSet(
      `stats:v2:${sortedKey}`,
      () => fetchGameStatsChunk(chunk),
      1800
    );

    for (const stat of data) {
      if (!seen.has(stat.id)) {
        seen.add(stat.id);
        allStats.push(stat);
      }
    }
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
    const visits = resolveGameVisits(stat?.visits, game.placeVisits);
    const isPrivate = visits === 0 && !thumbnailUrl;
    const solo = isSoloCreator(game, userId);

    let verificationStatus: PortfolioGame["verificationStatus"] = "unverified";
    let verificationScore = 0;
    let verificationNote: string | undefined;

    if (solo && !source.isGroupGame) {
      verificationStatus = "verified";
      verificationScore = 85;
    } else if (source.isGroupGame && source.roleTrust) {
      if (source.roleTrust.trustLevel === "verified_owner") {
        verificationStatus = "verified";
        verificationScore = 95;
      } else if (source.roleTrust.trustLevel === "trusted_role") {
        verificationStatus = "unverified";
        verificationScore = 50;
      } else if (
        source.roleTrust.trustLevel === "role_name_mismatch" ||
        source.roleTrust.trustLevel === "suspicious_rank"
      ) {
        verificationStatus =
          source.roleTrust.trustLevel === "suspicious_rank"
            ? "suspicious"
            : "role_mismatch";
        verificationScore = 0;
        verificationNote = source.roleTrust.displayNote;
      }
    }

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
      verificationScore,
      verificationStatus,
      verificationNote,
      isGroupGame: source.isGroupGame,
      groupName: source.groupName,
      isPrivate,
      isSolo: solo && !source.isGroupGame,
      createdAt: game.created,
      lastSynced: new Date().toISOString(),
    };
  });

  const sorted = portfolioGames.sort((a, b) => b.visits - a.visits);

  console.log(
    `[roblox] buildPortfolioGames userId=${userId}: ${sorted.length} games, ` +
      `visit sum=${sorted.reduce((s, g) => s + g.visits, 0)}`
  );

  const jailbreak = sorted.find((g) =>
    g.title.toLowerCase().includes("jailbreak")
  );
  if (jailbreak) {
    console.log(
      `[roblox] Jailbreak found: universeId=${jailbreak.universeId} visits=${jailbreak.visits}`
    );
  }

  return sorted;
}

function buildStats(games: PortfolioGame[], label?: string) {
  return buildPortfolioStats(games, label);
}

async function fetchFreshProfile(
  username: string,
  theme?: Partial<ProfileTheme>,
  options?: { retry?: boolean }
): Promise<PortfolioProfile | null> {
  const user = await getUserByUsername(username);
  if (!user) return null;

  const countKey = `portfolio:gamecount:${username.toLowerCase()}`;
  const prevCount = await cacheGet<number>(countKey);

  const [avatarUrl, sources] = await Promise.all([
    getUserAvatar(user.id),
    getAllGameSources(user.id),
  ]);

  if (
    !options?.retry &&
    prevCount &&
    prevCount > 0 &&
    Math.abs(sources.length - prevCount) / prevCount > 0.2
  ) {
    console.warn(
      `[roblox] game count drift for ${username}: was ${prevCount}, now ${sources.length} — retrying`
    );
    await cacheDelete(`games:user:v5:${user.id}`);
    await cacheDelete(`groups:roles:${user.id}`);
    return fetchFreshProfile(username, theme, { retry: true });
  }

  await cacheSet(countKey, sources.length, 30 * 60);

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
    stats: buildStats(portfolioGames, username),
    lastUpdated: new Date().toISOString(),
    cached: false,
    apiError: false,
  };
}

export async function invalidateUserGameCache(userId: number): Promise<void> {
  await cacheDelete(`games:user:v5:${userId}`);
  await cacheDelete(`groups:roles:${userId}`);
}

export async function fetchPortfolioGamesForUser(
  userId: number
): Promise<PortfolioGame[]> {
  const sources = await getAllGameSources(userId);
  return buildPortfolioGames(sources, userId);
}

export async function buildPortfolioProfile(
  username: string,
  theme?: Partial<ProfileTheme>,
  options?: { skipCache?: boolean }
): Promise<PortfolioProfile | null> {
  const cacheKey = `portfolio:v5:${username.toLowerCase()}`;

  if (options?.skipCache) {
    await cacheDelete(cacheKey);
  }

  try {
    const { data, cached } = options?.skipCache
      ? { data: await fetchFreshProfile(username, theme), cached: false }
      : await cacheGetOrSet(cacheKey, () =>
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
