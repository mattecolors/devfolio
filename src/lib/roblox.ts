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
  ROLE_VERIFICATION_ENABLED,
  type RoleTrustAssessment,
} from "./group-roles";
import {
  buildPortfolioStats,
  resolveGameVisits,
} from "./visit-stats";
import { debugLog, isDebugUser } from "./roblox-debug";
import {
  lookupRobloxUsername,
  lookupErrorMessage,
  type UsernameLookupResult,
} from "./username-lookup";
import { fetchJsonWithRetry } from "./roblox-http";
import {
  fetchSingleGroupGames,
  fetchGroupGamesThrottled,
  type GroupRoleEntry,
} from "./group-games-fetch";

const ROBLOX_HEADERS = {
  Accept: "application/json",
};

const MAX_GAME_PAGES = 100;

/** Re-enable app-level cache now that group fetch is throttled. */
const ROBLOX_FETCH_NO_STORE = false;

interface PipelineOptions {
  skipCache?: boolean;
  debugUsername?: string;
  soloOnly?: boolean;
}

interface RobloxFetchOptions {
  noStore?: boolean;
}

interface GameSourcesResult {
  sources: GameSource[];
  groupFetch: { total: number; succeeded: number; failed: number };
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

async function robloxFetch<T>(
  url: string,
  _options?: RobloxFetchOptions
): Promise<T> {
  const { data } = await fetchJsonWithRetry<T>(url);
  return data;
}

export async function getUserByUsername(
  username: string
): Promise<RobloxUser | null> {
  const result = await lookupRobloxUsername(username);
  if (result.status === "found") return result.user;
  if (result.status === "not_found") return null;
  return null;
}

/** Lookup with full result — use in API routes to differentiate errors. */
export { lookupRobloxUsername, lookupErrorMessage };
export type { UsernameLookupResult };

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
  cursor?: string,
  options?: RobloxFetchOptions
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
  const res = await robloxFetch<GamesPageResponse>(url, options);
  return {
    ...res,
    data: (res.data ?? []).map(normalizeRobloxGame),
  };
}

async function fetchUserGamesDirect(
  userId: number,
  debugUsername?: string,
  options?: RobloxFetchOptions
): Promise<RobloxGame[]> {
  const allGames: RobloxGame[] = [];
  const seen = new Set<number>();

  async function paginate(accessFilter?: number) {
    let cursor: string | undefined;
    let pages = 0;

    do {
      const page = await fetchUserGamesPage(
        userId,
        accessFilter,
        cursor,
        options
      );

      debugLog(debugUsername, "user games page", {
        page: pages + 1,
        accessFilter: accessFilter ?? "none",
        dataLength: page.data.length,
        nextPageCursor: page.nextPageCursor ?? null,
        cursorUsed: cursor ?? null,
      });

      for (const game of page.data) {
        if (!seen.has(game.id)) {
          seen.add(game.id);
          allGames.push(game);
        }
      }

      if (page.data.length === 0) {
        debugLog(debugUsername, "user games pagination stopped — empty page");
        break;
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

  debugLog(
    debugUsername,
    "user games FINAL combined length after pagination:",
    allGames.length
  );
  console.log(`[roblox] fetched ${allGames.length} user games for ${userId}`);
  return allGames;
}

export async function getUserGames(
  userId: number,
  pipeline?: PipelineOptions
): Promise<RobloxGame[]> {
  const cacheKey = `games:user:v6:${userId}`;
  const skip = pipeline?.skipCache || ROBLOX_FETCH_NO_STORE;

  if (skip) {
    return fetchUserGamesDirect(userId, pipeline?.debugUsername, {
      noStore: true,
    });
  }

  const { data } = await cacheGetOrSet(cacheKey, () =>
    fetchUserGamesDirect(userId, pipeline?.debugUsername)
  );
  return data;
}

async function fetchUserGroupRolesDirect(
  userId: number,
  options?: RobloxFetchOptions
): Promise<GroupRoleEntry[]> {
  try {
    const res = await robloxFetch<{ data: GroupRoleEntry[] }>(
      `https://groups.roblox.com/v1/users/${userId}/groups/roles`,
      options
    );
    return res.data ?? [];
  } catch (err) {
    console.error(`[roblox] group roles failed for ${userId}:`, err);
    return [];
  }
}

export async function getUserGroupRoles(
  userId: number,
  pipeline?: PipelineOptions
): Promise<GroupRoleEntry[]> {
  const cacheKey = `groups:roles:${userId}`;
  const skip = pipeline?.skipCache || ROBLOX_FETCH_NO_STORE;

  if (skip) {
    return fetchUserGroupRolesDirect(userId, { noStore: true });
  }

  const { data } = await cacheGetOrSet(cacheKey, () =>
    fetchUserGroupRolesDirect(userId)
  );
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

async function fetchGroupGamesDirect(
  groupId: number,
  debugUsername?: string,
  groupName?: string
): Promise<RobloxGame[]> {
  debugLog(debugUsername, "fetchSingleGroupGames", { groupId, groupName });
  return fetchSingleGroupGames(groupId);
}

export async function getGroupGames(
  groupId: number,
  pipeline?: PipelineOptions & { groupName?: string }
): Promise<RobloxGame[]> {
  const cacheKey = `games:group:v5:${groupId}`;
  const skip = pipeline?.skipCache || ROBLOX_FETCH_NO_STORE;

  if (skip) {
    return fetchGroupGamesDirect(groupId, pipeline?.debugUsername, pipeline?.groupName);
  }

  const { data } = await cacheGetOrSet(cacheKey, () =>
    fetchGroupGamesDirect(groupId, pipeline?.debugUsername, pipeline?.groupName)
  );
  return data;
}

async function getAllGameSources(
  userId: number,
  pipeline?: PipelineOptions
): Promise<GameSourcesResult> {
  const debugUsername = pipeline?.debugUsername;

  const [userGames, groupRoles] = await Promise.all([
    getUserGames(userId, pipeline),
    pipeline?.soloOnly
      ? Promise.resolve([] as GroupRoleEntry[])
      : getUserGroupRoles(userId, pipeline),
  ]);

  debugLog(debugUsername, "solo user games count:", userGames.length);
  debugLog(debugUsername, "total groups checked:", groupRoles.length);

  const sources: GameSource[] = userGames.map((game) => ({
    game,
    isGroupGame: false,
  }));

  const seenIds = new Set(userGames.map((g) => g.id));

  if (pipeline?.soloOnly || groupRoles.length === 0) {
    return {
      sources,
      groupFetch: { total: groupRoles.length, succeeded: 0, failed: 0 },
    };
  }

  const groupsToFetch = groupRoles;

  debugLog(
    debugUsername,
    "groups to fetch (throttled, verification disabled):",
    groupsToFetch.length
  );

  let groupsWithGames = 0;
  let groupGamesAdded = 0;

  const { results: groupResults, succeeded, failed } =
    await fetchGroupGamesThrottled(groupsToFetch);

  for (const result of groupResults) {
    const entry = result.entry;
    const groupGames = result.games;

    if (!result.succeeded) {
      debugLog(debugUsername, "group fetch FAILED", {
        groupId: entry.group.id,
        groupName: entry.group.name,
        error: result.error,
      });
      continue;
    }

    const newGames = groupGames.filter((g) => !seenIds.has(g.id));

    debugLog(debugUsername, "group fetch result", {
      groupId: entry.group.id,
      groupName: entry.group.name,
      role: entry.role.name,
      totalGroupGames: groupGames.length,
      newGamesAfterDedup: newGames.length,
    });

    if (newGames.length > 0) {
      groupsWithGames++;
      groupGamesAdded += newGames.length;
    }

    for (const game of groupGames) {
      if (seenIds.has(game.id)) continue;
      seenIds.add(game.id);
      sources.push({
        game,
        isGroupGame: true,
        groupName: entry.group.name,
        groupId: entry.group.id,
        roleName: entry.role.name,
        roleRank: entry.role.rank,
        roleTrust: undefined,
        groupOwnerId: 0,
        groupMemberCount: undefined,
      });
    }
  }

  debugLog(debugUsername, "group summary", {
    groupsChecked: groupsToFetch.length,
    groupsSucceeded: succeeded,
    groupsFailed: failed,
    groupsWithNewGames: groupsWithGames,
    groupGamesAdded,
    finalMergedLength: sources.length,
  });

  console.log(
    "FINAL GAME COUNT:",
    sources.length,
    "FINAL VISIT SUM (sources, pre-stats):",
    sources.reduce((sum, s) => sum + Number(s.game.placeVisits ?? 0), 0),
    `groupFetch: ${succeeded}/${groupsToFetch.length} ok, ${failed} failed`
  );
  console.log(`[roblox] total game sources for ${userId}: ${sources.length}`);

  return {
    sources,
    groupFetch: {
      total: groupsToFetch.length,
      succeeded,
      failed,
    },
  };
}

async function fetchGameStatsChunk(
  universeIds: number[],
  options?: RobloxFetchOptions
): Promise<RobloxGameStats[]> {
  if (universeIds.length === 0) return [];

  const ids = universeIds.join(",");
  const res = await robloxFetch<{ data: RobloxGameStats[] }>(
    `https://games.roblox.com/v1/games?universeIds=${ids}`,
    options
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
            `https://games.roblox.com/v1/games?universeIds=${id}`,
            options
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
  universeIds: number[],
  pipeline?: PipelineOptions
): Promise<RobloxGameStats[]> {
  if (universeIds.length === 0) return [];

  const allStats: RobloxGameStats[] = [];
  const seen = new Set<number>();
  const chunkSize = 50;
  const fetchOptions = { noStore: true };
  const skip = pipeline?.skipCache || ROBLOX_FETCH_NO_STORE;

  for (let i = 0; i < universeIds.length; i += chunkSize) {
    const chunk = universeIds.slice(i, i + chunkSize);
    const sortedKey = [...chunk].sort((a, b) => a - b).join(",");

    let data: RobloxGameStats[];
    if (skip) {
      data = await fetchGameStatsChunk(chunk, fetchOptions);
    } else {
      const cacheKey = `stats:v3:${sortedKey}`;
      const hit = await cacheGet<RobloxGameStats[]>(cacheKey);
      if (hit && hit.length >= chunk.length) {
        data = hit;
      } else {
        if (hit && hit.length < chunk.length) {
          console.warn(
            `[roblox] stale incomplete stats cache ${hit.length}/${chunk.length} — refetching`
          );
        }
        data = await fetchGameStatsChunk(chunk, fetchOptions);
        if (data.length >= chunk.length) {
          await cacheSet(cacheKey, data, 1800);
        }
      }
    }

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
  userId: number,
  pipeline?: PipelineOptions
): Promise<PortfolioGame[]> {
  if (sources.length === 0) return [];

  const games = sources.map((s) => s.game);
  const universeIds = games.map((g) => g.id);
  const debugUsername = pipeline?.debugUsername;

  const [stats, thumbnails, votesList] = await Promise.all([
    getGameStats(universeIds, pipeline),
    getGameThumbnails(universeIds),
    Promise.all(games.map((g) => getGameVotes(g.id))),
  ]);

  const statsMap = new Map(stats.map((s) => [s.id, s]));

  let visitSum = 0;
  const portfolioGames: PortfolioGame[] = sources.map((source, i) => {
    const game = source.game;
    const stat = statsMap.get(game.id);
    const votes = votesList[i];
    const thumbnailUrl = thumbnails[game.id] ?? "";
    const visits = resolveGameVisits(stat?.visits, game.placeVisits);
    visitSum = visitSum + visits;

    debugLog(debugUsername, "visit tally", {
      title: game.name,
      universeId: game.id,
      statVisits: stat?.visits ?? null,
      placeVisits: game.placeVisits ?? null,
      resolved: visits,
      runningSum: visitSum,
    });

    const isPrivate = visits === 0 && !thumbnailUrl;
    const solo = isSoloCreator(game, userId);

    let verificationStatus: PortfolioGame["verificationStatus"] = "unverified";
    let verificationScore = 0;
    let verificationNote: string | undefined;

    if (solo && !source.isGroupGame) {
      verificationStatus = "verified";
      verificationScore = 85;
    } else if (ROLE_VERIFICATION_ENABLED && source.isGroupGame && source.roleTrust) {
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

  debugLog(debugUsername, "FINAL visit sum after all games:", visitSum);
  debugLog(
    debugUsername,
    "FINAL merged games array length (must match displayed count):",
    sorted.length
  );

  console.log(
    "FINAL GAME COUNT:",
    sorted.length,
    "FINAL VISIT SUM:",
    sorted.reduce((sum, g) => sum + Number(g.visits), 0)
  );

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
  options?: { retry?: boolean; skipCache?: boolean; soloOnly?: boolean }
): Promise<PortfolioProfile | null> {
  const user = await getUserByUsername(username);
  if (!user) return null;

  const pipeline: PipelineOptions = {
    skipCache: options?.skipCache || ROBLOX_FETCH_NO_STORE,
    debugUsername: isDebugUser(username) ? username : undefined,
    soloOnly: options?.soloOnly,
  };

  const countKey = `portfolio:gamecount:${username.toLowerCase()}`;
  const prevCount = await cacheGet<number>(countKey);

  const [avatarUrl, { sources, groupFetch }] = await Promise.all([
    getUserAvatar(user.id),
    getAllGameSources(user.id, pipeline),
  ]);

  debugLog(username, "sources before buildPortfolioGames:", sources.length);

  if (
    !options?.retry &&
    !options?.soloOnly &&
    prevCount &&
    prevCount > 0 &&
    Math.abs(sources.length - prevCount) / prevCount > 0.2
  ) {
    console.warn(
      `[roblox] game count drift for ${username}: was ${prevCount}, now ${sources.length} — retrying with cache bust`
    );
    await invalidateUserGameCache(user.id, username);
    return fetchFreshProfile(username, theme, { retry: true, skipCache: true });
  }

  if (!options?.soloOnly) {
    await cacheSet(countKey, sources.length, 30 * 60);
  }

  const portfolioGames = await buildPortfolioGames(sources, user.id, pipeline);

  const groupSyncStatus = options?.soloOnly
    ? "syncing"
    : groupFetch.failed > 0
      ? "partial"
      : "complete";

  const groupSyncNote = options?.soloOnly
    ? "Syncing group games… (this can take up to 15 seconds for accounts with many groups)"
    : groupFetch.failed > 0
      ? `Still syncing some group games… (${groupFetch.succeeded}/${groupFetch.total} groups loaded)`
      : undefined;

  console.log(
    "FINAL GAME COUNT:",
    portfolioGames.length,
    "FINAL VISIT SUM:",
    portfolioGames.reduce((sum, g) => sum + Number(g.visits), 0)
  );
  console.log(
    `[roblox] profile ${username}: ${portfolioGames.length} games built, ` +
      `stats.totalGames will be ${portfolioGames.length}, ` +
      `stats.totalVisits will be ${portfolioGames.reduce((s, g) => s + g.visits, 0)}, ` +
      `groupSync=${groupSyncStatus}`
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
    groupSyncStatus,
    groupSyncNote,
  };
}

export async function buildQuickPortfolioProfile(
  username: string,
  theme?: Partial<ProfileTheme>
): Promise<PortfolioProfile | null> {
  return fetchFreshProfile(username, theme, { soloOnly: true });
}

export async function invalidateUserGameCache(
  userId: number,
  username?: string
): Promise<void> {
  await cacheDelete(`games:user:v6:${userId}`);
  await cacheDelete(`games:user:v5:${userId}`);
  await cacheDelete(`groups:roles:${userId}`);

  if (username) {
    const slug = username.toLowerCase();
    await cacheDelete(`user:username:${slug}`);
    await cacheDelete(`user:username:v2:${slug}`);
    await cacheDelete(`portfolio:v7:${slug}`);
    await cacheDelete(`portfolio:v6:${slug}`);
    await cacheDelete(`portfolio:v5:${slug}`);
    await cacheDelete(`portfolio:gamecount:${slug}`);
  }

  const roles = await fetchUserGroupRolesDirect(userId, { noStore: true });
  await Promise.all(
    roles.map((entry) =>
      Promise.all([
        cacheDelete(`games:group:v5:${entry.group.id}`),
        cacheDelete(`games:group:v4:${entry.group.id}`),
      ])
    )
  );

  console.log(
    `[roblox] invalidated caches for userId=${userId}` +
      (username ? ` username=${username}` : "") +
      ` (${roles.length} group caches cleared)`
  );
}

export async function fetchPortfolioGamesForUser(
  userId: number,
  username?: string
): Promise<PortfolioGame[]> {
  const pipeline: PipelineOptions = {
    skipCache: true,
    debugUsername: username && isDebugUser(username) ? username : undefined,
  };
  const { sources } = await getAllGameSources(userId, pipeline);
  return buildPortfolioGames(sources, userId, pipeline);
}

export async function buildPortfolioProfile(
  username: string,
  theme?: Partial<ProfileTheme>,
  options?: { skipCache?: boolean; quick?: boolean }
): Promise<PortfolioProfile | null> {
  const cacheKey = `portfolio:v7:${username.toLowerCase()}`;

  if (options?.quick) {
    return fetchFreshProfile(username, theme, { soloOnly: true });
  }

  const useFresh = options?.skipCache || ROBLOX_FETCH_NO_STORE;

  if (useFresh) {
    await cacheDelete(cacheKey);
    await cacheDelete(`portfolio:v6:${username.toLowerCase()}`);
    await cacheDelete(`portfolio:v5:${username.toLowerCase()}`);
  }

  try {
    const { data, cached } = useFresh
      ? {
          data: await fetchFreshProfile(username, theme, { skipCache: true }),
          cached: false,
        }
      : await cacheGetOrSet(cacheKey, () => fetchFreshProfile(username, theme));

    if (!data) return null;

    const profile = {
      ...data,
      cached,
      groupSyncStatus: data.groupSyncStatus ?? ("complete" as const),
    };

    console.log(
      "FINAL GAME COUNT:",
      profile.games.length,
      "FINAL VISIT SUM:",
      profile.games.reduce((sum, g) => sum + Number(g.visits), 0)
    );

    if (isDebugUser(username)) {
      debugLog(username, "buildPortfolioProfile returning", {
        gamesLength: profile.games.length,
        totalGamesStat: profile.stats.totalGames,
        totalVisitsStat: profile.stats.totalVisits,
        cached,
        groupSyncStatus: profile.groupSyncStatus,
      });
    }

    return profile;
  } catch (error) {
    console.error(`[roblox] Failed to build portfolio for ${username}:`, error);

    const stale = await cacheGet<PortfolioProfile>(cacheKey);
    if (stale) {
      console.warn(
        `[roblox] returning stale portfolio cache for ${username} after error`
      );
      return {
        ...stale,
        cached: true,
        apiError: true,
      };
    }

    const soloFallback = await fetchFreshProfile(username, theme, {
      soloOnly: true,
    }).catch(() => null);

    if (soloFallback) {
      console.warn(
        `[roblox] returning solo-only fallback for ${username} after full build error`
      );
      return {
        ...soloFallback,
        groupSyncStatus: "partial",
        groupSyncNote:
          "Full group sync failed — showing solo games. Try refreshing in a moment.",
        apiError: true,
      };
    }

    return null;
  }
}
