import type {
  RobloxUser,
  RobloxGame,
  RobloxGameStats,
  RobloxGameVotes,
  PortfolioProfile,
  PortfolioGame,
  ProfileTheme,
  SyncProgress,
} from "@/types";
import { DEFAULT_THEME } from "@/types";
import { cacheGet, cacheGetOrSet, cacheDelete, cacheSet } from "./cache";
import { getAccountAge, getMemberSinceYear } from "./utils";
import { mapGenre } from "./genres";
import {
  assessGroupRoleTrust,
  ROLE_VERIFICATION_ENABLED,
  shouldIncludeGroupGames,
  needsOwnerLookup,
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
import {
  fetchJsonWithRetry,
  sleep,
  UNIVERSE_ID_CHUNK_DELAY_MS,
  UNIVERSE_ID_CHUNK_SIZE,
} from "./roblox-http";
import {
  fetchSingleGroupGames,
  fetchGroupGamesThrottled,
  type GroupRoleEntry,
} from "./group-games-fetch";
import {
  getGroupBlacklists,
  isMembershipBlacklisted,
} from "./group-blacklist";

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
  soloFast?: boolean;
  groupChunkIndex?: number;
  groupChunkSize?: number;
}

const DEFAULT_GROUPS_PER_CHUNK = 10;

const GROUP_GAMES_CACHE_TTL = 2 * 60 * 60;
/** Finished profile scans are reused for this long; the Refresh button forces a rescan. */
const PORTFOLIO_CACHE_TTL = 2 * 60 * 60;

function groupGamesCacheKey(groupId: number): string {
  return `games:group:v5:${groupId}`;
}

async function persistGroupFetchResultsToCache(
  results: Awaited<ReturnType<typeof fetchGroupGamesThrottled>>["results"]
): Promise<void> {
  await Promise.all(
    results
      .filter((r) => r.succeeded)
      .map((r) =>
        cacheSet(groupGamesCacheKey(r.entry.group.id), r.games, GROUP_GAMES_CACHE_TTL)
      )
  );
}

async function loadGroupSourcesFromCache(
  entries: GroupRoleEntry[],
  seenIds: Set<number>,
  context?: { userId: number; ownerIds: Map<number, number> }
): Promise<{ sources: GameSource[]; missing: GroupRoleEntry[] }> {
  const sources: GameSource[] = [];
  const missing: GroupRoleEntry[] = [];

  for (const entry of entries) {
    const cached = await cacheGet<RobloxGame[]>(groupGamesCacheKey(entry.group.id));
    if (!cached) {
      missing.push(entry);
      continue;
    }

    const ownerId = context?.ownerIds.get(entry.group.id) ?? 0;
    const roleTrust =
      context?.userId !== undefined
        ? assessGroupRoleTrust({
            roleName: entry.role.name,
            roleRank: entry.role.rank,
            userId: context.userId,
            groupOwnerId: ownerId,
          })
        : undefined;

    for (const game of cached) {
      if (seenIds.has(game.id)) continue;
      seenIds.add(game.id);
      sources.push({
        game,
        isGroupGame: true,
        groupName: entry.group.name,
        groupId: entry.group.id,
        roleName: entry.role.name,
        roleRank: entry.role.rank,
        roleTrust,
        groupOwnerId: ownerId,
        groupMemberCount: undefined,
      });
    }
  }

  return { sources, missing };
}

function roleFilterCacheKey(userId: number): string {
  return `portfolio:role-filter:${userId}`;
}

function syncProgressCacheKey(userId: number): string {
  return `portfolio:sync-progress:${userId}`;
}

interface RoleFilterCache {
  ownerIds: Record<string, number>;
  qualifyingGroupIds: number[];
  membershipsTotal: number;
  membershipsVerified: number;
  complete: boolean;
}

interface SyncProgressCache extends SyncProgress {
  updatedAt: string;
}

function toSyncProgress(cache: SyncProgressCache): SyncProgress {
  return {
    phase: cache.phase,
    soloGamesLoaded: cache.soloGamesLoaded,
    groupsTotal: cache.groupsTotal,
    groupsProcessed: cache.groupsProcessed,
    gamesFoundSoFar: cache.gamesFoundSoFar,
  };
}

async function fetchGroupOwnerIdDirect(groupId: number): Promise<number> {
  try {
    const { data } = await fetchJsonWithRetry<{
      owner?: { userId?: number };
    }>(`https://groups.roblox.com/v1/groups/${groupId}`);
    return data.owner?.userId ?? 0;
  } catch (err) {
    console.error(`[roblox] owner lookup failed groupId=${groupId}:`, err);
    return 0;
  }
}

async function filterQualifyingGroupRoles(
  userId: number,
  groupRoles: GroupRoleEntry[],
  debugUsername?: string
): Promise<{
  qualifying: GroupRoleEntry[];
  ownerIds: Map<number, number>;
  excluded: number;
}> {
  const ownerIds = new Map<number, number>();
  const qualifying: GroupRoleEntry[] = [];
  let excluded = 0;

  console.log(
    `[roblox] starting role verification for ${groupRoles.length} groups, userId=${userId}`
  );

  const blacklists = await getGroupBlacklists();

  try {
    for (const entry of groupRoles) {
      const groupId = entry.group.id;
      const groupName = entry.group.name;
      console.log(`Processing group: ${groupId} ${groupName}`);

      if (isMembershipBlacklisted(groupId, entry.role.id, blacklists)) {
        excluded++;
        debugLog(debugUsername, "group excluded by blacklist", {
          groupId,
          groupName,
          roleId: entry.role.id,
        });
        console.log(`Finished group: ${groupId} included: false (blacklisted)`);
        continue;
      }

      let wasIncluded = false;
      try {
        let ownerId = 0;

        if (needsOwnerLookup(entry.role.name, entry.role.rank)) {
          ownerId = ownerIds.get(groupId) ?? (await fetchGroupOwnerIdDirect(groupId));
          ownerIds.set(groupId, ownerId);
          await sleep(400);
        }

        wasIncluded = shouldIncludeGroupGames({
          userId,
          groupOwnerId: ownerId,
          roleName: entry.role.name,
          roleRank: entry.role.rank,
        });

        if (wasIncluded) {
          qualifying.push(entry);
        } else {
          excluded++;
          debugLog(debugUsername, "group excluded by role filter", {
            groupId,
            groupName,
            role: entry.role.name,
            rank: entry.role.rank,
            ownerId,
          });
        }
      } catch (groupErr) {
        excluded++;
        console.error(
          `[roblox] role verification error groupId=${groupId} (${groupName}):`,
          groupErr
        );
      }

      console.log(`Finished group: ${groupId} included: ${wasIncluded}`);
    }
  } catch (err) {
    console.error(
      `[roblox] role verification loop failed userId=${userId}:`,
      err
    );
  }

  console.log(
    `[roblox] role filter userId=${userId}: ${qualifying.length}/${groupRoles.length} groups qualify (${excluded} excluded)`
  );

  return { qualifying, ownerIds, excluded };
}

async function getRoleFilterState(
  userId: number,
  groupRoles: GroupRoleEntry[],
  pipeline?: PipelineOptions,
  debugUsername?: string
): Promise<{
  qualifying: GroupRoleEntry[];
  ownerIds: Map<number, number>;
  membershipsTotal: number;
}> {
  if (!ROLE_VERIFICATION_ENABLED || groupRoles.length === 0) {
    return {
      qualifying: groupRoles,
      ownerIds: new Map(),
      membershipsTotal: groupRoles.length,
    };
  }

  const cacheKey = roleFilterCacheKey(userId);
  const bustCache = pipeline?.skipCache;
  const chunkIndex = pipeline?.groupChunkIndex;

  if (chunkIndex === 0 && bustCache) {
    await cacheDelete(cacheKey);
  }

  if (chunkIndex !== undefined && chunkIndex > 0 && !bustCache) {
    const cached = await cacheGet<RoleFilterCache>(cacheKey);
    if (cached?.complete) {
      const ownerIds = new Map(
        Object.entries(cached.ownerIds).map(([k, v]) => [Number(k), v])
      );
      const qualSet = new Set(cached.qualifyingGroupIds);
      return {
        qualifying: groupRoles.filter((e) => qualSet.has(e.group.id)),
        ownerIds,
        membershipsTotal: cached.membershipsTotal,
      };
    }
  }

  const existing = await cacheGet<RoleFilterCache>(cacheKey);
  if (existing?.complete && !bustCache) {
    const ownerIds = new Map(
      Object.entries(existing.ownerIds).map(([k, v]) => [Number(k), v])
    );
    const qualSet = new Set(existing.qualifyingGroupIds);
    return {
      qualifying: groupRoles.filter((e) => qualSet.has(e.group.id)),
      ownerIds,
      membershipsTotal: existing.membershipsTotal,
    };
  }

  const filtered = await filterQualifyingGroupRoles(
    userId,
    groupRoles,
    debugUsername
  );

  await cacheSet(
    cacheKey,
    {
      ownerIds: Object.fromEntries(filtered.ownerIds),
      qualifyingGroupIds: filtered.qualifying.map((e) => e.group.id),
      membershipsTotal: groupRoles.length,
      membershipsVerified: groupRoles.length,
      complete: true,
    } satisfies RoleFilterCache,
    GROUP_GAMES_CACHE_TTL
  );

  return {
    qualifying: filtered.qualifying,
    ownerIds: filtered.ownerIds,
    membershipsTotal: groupRoles.length,
  };
}

async function updateSyncProgress(
  userId: number,
  progress: SyncProgressCache
): Promise<void> {
  await cacheSet(syncProgressCacheKey(userId), progress, GROUP_GAMES_CACHE_TTL);
}

export async function getSyncProgress(
  userId: number
): Promise<SyncProgress | null> {
  const cached = await cacheGet<SyncProgressCache>(syncProgressCacheKey(userId));
  return cached ? toSyncProgress(cached) : null;
}

interface RobloxFetchOptions {
  noStore?: boolean;
}

interface GameSourcesResult {
  sources: GameSource[];
  chunkSources?: GameSource[];
  groupFetch: { total: number; succeeded: number; failed: number };
  groupChunk?: {
    index: number;
    total: number;
    next: number | null;
    isComplete: boolean;
  };
  syncProgress?: SyncProgress;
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

function mergeGroupResultsIntoSources(
  results: Awaited<ReturnType<typeof fetchGroupGamesThrottled>>["results"],
  sources: GameSource[],
  seenIds: Set<number>,
  context?: { userId: number; ownerIds: Map<number, number> }
): { added: number; withGames: number } {
  let added = 0;
  let withGames = 0;

  for (const result of results) {
    const entry = result.entry;
    const groupGames = result.games;

    if (!result.succeeded) continue;

    const ownerId = context?.ownerIds.get(entry.group.id) ?? 0;
    const roleTrust =
      context?.userId !== undefined
        ? assessGroupRoleTrust({
            roleName: entry.role.name,
            roleRank: entry.role.rank,
            userId: context.userId,
            groupOwnerId: ownerId,
          })
        : undefined;

    const newGames = groupGames.filter((g) => !seenIds.has(g.id));
    if (newGames.length > 0) withGames++;
    added += newGames.length;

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
        roleTrust,
        groupOwnerId: ownerId,
        groupMemberCount: undefined,
      });
    }
  }

  return { added, withGames };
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

  let rolesToFetch = groupRoles;
  let groupOwnerIds = new Map<number, number>();
  let membershipsTotal = groupRoles.length;

  if (!pipeline?.soloOnly && groupRoles.length > 0) {
    const filtered = await getRoleFilterState(
      userId,
      groupRoles,
      pipeline,
      debugUsername
    );
    rolesToFetch = filtered.qualifying;
    groupOwnerIds = filtered.ownerIds;
    membershipsTotal = filtered.membershipsTotal;
  }

  const mergeContext = { userId, ownerIds: groupOwnerIds };

  if (pipeline?.soloOnly || rolesToFetch.length === 0) {
    return {
      sources,
      groupFetch: { total: groupRoles.length, succeeded: 0, failed: 0 },
    };
  }

  const groupsPerChunk = pipeline?.groupChunkSize ?? DEFAULT_GROUPS_PER_CHUNK;

  // Chunked group sync — one slice per request (stateless; per-group cache + client merge)
  if (pipeline?.groupChunkIndex !== undefined) {
    const chunkIndex = pipeline.groupChunkIndex;
    const totalGroups = rolesToFetch.length;
    const totalChunks = Math.max(1, Math.ceil(totalGroups / groupsPerChunk));

    const start = chunkIndex * groupsPerChunk;
    const chunk = rolesToFetch.slice(start, start + groupsPerChunk);
    let chunkSucceeded = 0;
    let chunkFailed = 0;
    const chunkSources: GameSource[] = [];

    if (chunk.length > 0) {
      const { results, succeeded, failed } =
        await fetchGroupGamesThrottled(chunk);
      chunkSucceeded = succeeded;
      chunkFailed = failed;
      await persistGroupFetchResultsToCache(results);

      mergeGroupResultsIntoSources(results, chunkSources, new Set(seenIds), mergeContext);
    }

    const isComplete =
      chunk.length === 0 ||
      chunkIndex + 1 >= totalChunks ||
      start + groupsPerChunk >= totalGroups;

    let fullSources = sources;

    if (isComplete && totalGroups > 0) {
      const cumulativeSeen = new Set(seenIds);
      const { sources: cachedGroupSources, missing } =
        await loadGroupSourcesFromCache(rolesToFetch, cumulativeSeen, mergeContext);

      if (missing.length > 0) {
        console.warn(
          `[roblox] final chunk: ${missing.length} groups missing from cache — refetching`
        );
        const { results: refillResults } =
          await fetchGroupGamesThrottled(missing);
        await persistGroupFetchResultsToCache(refillResults);
        mergeGroupResultsIntoSources(refillResults, cachedGroupSources, cumulativeSeen, mergeContext);
      }

      fullSources = [...sources, ...cachedGroupSources];
    }

    console.log(
      `[roblox] group chunk ${chunkIndex + 1}/${totalChunks} userId=${userId}: ` +
        `chunkNew=${chunkSources.length}, total=${fullSources.length}, ` +
        `chunk ok=${chunkSucceeded} fail=${chunkFailed}, complete=${isComplete}`
    );

    const groupsFetchedEnd = Math.min(
      (chunkIndex + 1) * groupsPerChunk,
      totalGroups
    );
    const rolesFetchedSoFar = rolesToFetch.slice(0, groupsFetchedEnd);
    const gamesSeen = new Set(seenIds);
    const { sources: groupGamesSoFar } = await loadGroupSourcesFromCache(
      rolesFetchedSoFar,
      gamesSeen,
      mergeContext
    );
    const gamesFoundSoFar = sources.length + groupGamesSoFar.length;

    const qualTotal = rolesToFetch.length;
    const qualFetched = groupsFetchedEnd;
    const groupsProcessed =
      qualTotal > 0
        ? Math.min(
            membershipsTotal,
            Math.round((qualFetched / qualTotal) * membershipsTotal)
          )
        : membershipsTotal;

    const syncProgress: SyncProgressCache = {
      phase: isComplete ? "complete" : "verifying_groups",
      soloGamesLoaded: sources.length,
      groupsTotal: membershipsTotal,
      groupsProcessed,
      gamesFoundSoFar,
      updatedAt: new Date().toISOString(),
    };
    await updateSyncProgress(userId, syncProgress);

    return {
      sources: isComplete ? fullSources : sources,
      chunkSources,
      groupFetch: {
        total: totalGroups,
        succeeded: chunkSucceeded,
        failed: chunkFailed,
      },
      groupChunk: {
        index: chunkIndex,
        total: totalChunks,
        next: isComplete ? null : chunkIndex + 1,
        isComplete,
      },
      syncProgress: toSyncProgress(syncProgress),
    };
  }

  // Full group fetch (sync endpoint, debug route, no chunk param)
  const { results: groupResults, succeeded, failed } =
    await fetchGroupGamesThrottled(rolesToFetch);

  await persistGroupFetchResultsToCache(groupResults);

  let groupsWithGames = 0;
  let groupGamesAdded = 0;

  for (const result of groupResults) {
    if (!result.succeeded) {
      debugLog(debugUsername, "group fetch FAILED", {
        groupId: result.entry.group.id,
        groupName: result.entry.group.name,
        error: result.error,
      });
      continue;
    }

    const before = seenIds.size;
    const { added } = mergeGroupResultsIntoSources(
      [result],
      sources,
      seenIds,
      mergeContext
    );
    if (added > 0) groupsWithGames++;
    groupGamesAdded += added;

    debugLog(debugUsername, "group fetch result", {
      groupId: result.entry.group.id,
      groupName: result.entry.group.name,
      role: result.entry.role.name,
      totalGroupGames: result.games.length,
      newGamesAfterDedup: seenIds.size - before,
    });
  }

  debugLog(debugUsername, "group summary", {
    groupsChecked: rolesToFetch.length,
    groupsMembershipsTotal: groupRoles.length,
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
    `groupFetch: ${succeeded}/${rolesToFetch.length} ok, ${failed} failed`
  );
  console.log(`[roblox] total game sources for ${userId}: ${sources.length}`);

  return {
    sources,
    groupFetch: {
      total: groupRoles.length,
      succeeded,
      failed,
    },
    groupChunk: {
      index: 0,
      total: 1,
      next: null,
      isComplete: true,
    },
  };
}

async function fetchGameStatsChunk(
  universeIds: number[]
): Promise<RobloxGameStats[]> {
  if (universeIds.length === 0) return [];

  const ids = universeIds.join(",");
  const { data: res } = await fetchJsonWithRetry<{ data: RobloxGameStats[] }>(
    `https://games.roblox.com/v1/games?universeIds=${ids}`
  );
  const stats = res.data ?? [];

  if (stats.length < universeIds.length) {
    const returned = new Set(stats.map((s) => s.id));
    const missing = universeIds.filter((id) => !returned.has(id));
    console.warn(
      `[roblox] stats batch returned ${stats.length}/${universeIds.length}; refetching ${missing.length} individually`
    );

    for (const id of missing) {
      try {
        const { data: single } = await fetchJsonWithRetry<{
          data: RobloxGameStats[];
        }>(`https://games.roblox.com/v1/games?universeIds=${id}`);
        const stat = single.data?.[0];
        if (stat) stats.push(stat);
      } catch {
        // skip missing stat
      }
      await sleep(400);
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
  const skip = pipeline?.skipCache || ROBLOX_FETCH_NO_STORE;
  const chunkSize = UNIVERSE_ID_CHUNK_SIZE;

  for (let i = 0; i < universeIds.length; i += chunkSize) {
    const chunk = universeIds.slice(i, i + chunkSize);
    const sortedKey = [...chunk].sort((a, b) => a - b).join(",");

    let data: RobloxGameStats[];
    if (skip) {
      data = await fetchGameStatsChunk(chunk);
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
        data = await fetchGameStatsChunk(chunk);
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

    if (i + chunkSize < universeIds.length) {
      await sleep(UNIVERSE_ID_CHUNK_DELAY_MS);
    }
  }

  return allStats;
}

async function fetchGameVotesDirect(
  universeId: number
): Promise<RobloxGameVotes> {
  try {
    const { data } = await fetchJsonWithRetry<RobloxGameVotes>(
      `https://games.roblox.com/v1/games/${universeId}/votes`
    );
    return data;
  } catch {
    return { upVotes: 0, downVotes: 0 };
  }
}

export async function getGameVotes(
  universeId: number,
  options?: { skipCache?: boolean }
): Promise<RobloxGameVotes> {
  if (options?.skipCache) {
    return fetchGameVotesDirect(universeId);
  }

  const { data } = await cacheGetOrSet(`votes:${universeId}`, () =>
    fetchGameVotesDirect(universeId)
  );
  return data;
}

async function fetchThumbnailChunk(
  universeIds: number[]
): Promise<Record<number, string>> {
  if (universeIds.length === 0) return {};

  const ids = universeIds.join(",");
  const { data: res } = await fetchJsonWithRetry<{
    data: { targetId: number; imageUrl: string; state?: string }[];
  }>(
    `https://thumbnails.roblox.com/v1/games/icons?universeIds=${ids}&size=512x512&format=Png&returnPolicy=PlaceHolder`
  );

  const chunkMap: Record<number, string> = {};
  for (const item of res.data ?? []) {
    if (item.imageUrl && item.state !== "Blocked") {
      chunkMap[item.targetId] = item.imageUrl;
    }
  }
  return chunkMap;
}

export async function getGameThumbnails(
  universeIds: number[],
  pipeline?: PipelineOptions
): Promise<Record<number, string>> {
  if (universeIds.length === 0) return {};

  const map: Record<number, string> = {};
  const skip = pipeline?.skipCache || ROBLOX_FETCH_NO_STORE;
  const chunkSize = UNIVERSE_ID_CHUNK_SIZE;

  for (let i = 0; i < universeIds.length; i += chunkSize) {
    const chunk = universeIds.slice(i, i + chunkSize);
    const sortedKey = [...chunk].sort((a, b) => a - b).join(",");

    let chunkMap: Record<number, string>;
    if (skip) {
      chunkMap = await fetchThumbnailChunk(chunk);
    } else {
      const cacheKey = `thumbs:v2:${sortedKey}`;
      const hit = await cacheGet<Record<number, string>>(cacheKey);
      if (hit && Object.keys(hit).length > 0) {
        chunkMap = hit;
      } else {
        chunkMap = await fetchThumbnailChunk(chunk);
        if (Object.keys(chunkMap).length > 0) {
          await cacheSet(cacheKey, chunkMap, 1800);
        }
      }
    }

    Object.assign(map, chunkMap);

    if (i + chunkSize < universeIds.length) {
      await sleep(UNIVERSE_ID_CHUNK_DELAY_MS);
    }
  }

  return map;
}

function isSoloCreator(game: RobloxGame, userId: number): boolean {
  return game.creator?.type === "User" && game.creator.id === userId;
}

async function getGameVotesThrottled(
  universeIds: number[],
  options?: { delayMs?: number; skipCache?: boolean; batchSize?: number }
): Promise<RobloxGameVotes[]> {
  const delayMs = options?.delayMs ?? 300;
  const batchSize = options?.batchSize ?? 5;
  const results: RobloxGameVotes[] = [];

  for (let i = 0; i < universeIds.length; i += batchSize) {
    const batch = universeIds.slice(i, i + batchSize);
    const batchResults = await Promise.all(
      batch.map((id) => getGameVotes(id, { skipCache: options?.skipCache }))
    );
    results.push(...batchResults);
    if (delayMs > 0 && i + batchSize < universeIds.length) {
      await sleep(delayMs);
    }
  }

  return results;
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
  const throttleEnrichment =
    !pipeline?.soloFast && (pipeline?.skipCache || ROBLOX_FETCH_NO_STORE);

  let stats: RobloxGameStats[];
  let thumbnails: Record<number, string>;
  let votesList: RobloxGameVotes[];

  if (throttleEnrichment) {
    stats = await getGameStats(universeIds, pipeline);
    thumbnails = await getGameThumbnails(universeIds, pipeline);
    votesList = await getGameVotesThrottled(universeIds, {
      delayMs: 400,
      skipCache: true,
    });
  } else if (pipeline?.soloFast) {
    [stats, thumbnails, votesList] = await Promise.all([
      getGameStats(universeIds, pipeline),
      getGameThumbnails(universeIds, pipeline),
      getGameVotesThrottled(universeIds, { delayMs: 0, batchSize: 12 }),
    ]);
  } else {
    [stats, thumbnails, votesList] = await Promise.all([
      getGameStats(universeIds, pipeline),
      getGameThumbnails(universeIds, pipeline),
      getGameVotesThrottled(universeIds, { delayMs: 200 }),
    ]);
  }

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
      groupId: source.groupId ? String(source.groupId) : undefined,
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

async function getMembershipsTotal(
  userId: number,
  pipeline?: PipelineOptions
): Promise<number> {
  const cached = await cacheGet<RoleFilterCache>(roleFilterCacheKey(userId));
  if (cached?.membershipsTotal) return cached.membershipsTotal;

  const roles = await getUserGroupRoles(userId, pipeline);
  return roles.length;
}

async function fetchFreshProfile(
  username: string,
  theme?: Partial<ProfileTheme>,
  options?: {
    retry?: boolean;
    skipCache?: boolean;
    soloOnly?: boolean;
    groupChunkIndex?: number;
    groupChunkSize?: number;
  }
): Promise<PortfolioProfile | null> {
  const user = await getUserByUsername(username);
  if (!user) return null;

  const pipeline: PipelineOptions = {
    skipCache: options?.skipCache || ROBLOX_FETCH_NO_STORE,
    debugUsername: isDebugUser(username) ? username : undefined,
    soloOnly: options?.soloOnly,
    soloFast: options?.soloOnly,
    groupChunkIndex: options?.groupChunkIndex,
    groupChunkSize: options?.groupChunkSize,
  };

  const countKey = `portfolio:gamecount:${username.toLowerCase()}`;
  const prevCount = await cacheGet<number>(countKey);

  const [avatarUrl, membershipsTotal, gameSourcesResult] = await Promise.all([
    getUserAvatar(user.id),
    options?.soloOnly || options?.groupChunkIndex !== undefined
      ? getMembershipsTotal(user.id, pipeline)
      : Promise.resolve(0),
    getAllGameSources(user.id, pipeline),
  ]);

  const { sources, chunkSources, groupFetch, groupChunk, syncProgress } =
    gameSourcesResult;

  debugLog(username, "sources before buildPortfolioGames:", sources.length);

  const isChunkedSync =
    options?.groupChunkIndex !== undefined && groupChunk && !groupChunk.isComplete;
  const isCompleteSync =
    !options?.soloOnly &&
    (!groupChunk || groupChunk.isComplete) &&
    groupFetch.failed === 0;

  if (
    !options?.retry &&
    !options?.soloOnly &&
    options?.groupChunkIndex === undefined &&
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

  if (isCompleteSync) {
    await cacheSet(countKey, sources.length, 30 * 60);
  }

  let portfolioGames: PortfolioGame[];
  let chunkGames: PortfolioGame[] | undefined;

  if (groupChunk?.isComplete) {
    chunkGames = undefined;
    portfolioGames = await buildPortfolioGames(sources, user.id, pipeline);
  } else if (isChunkedSync && chunkSources && chunkSources.length > 0) {
    chunkGames = await buildPortfolioGames(chunkSources, user.id, pipeline);
    portfolioGames = [];
  } else if (isChunkedSync) {
    portfolioGames = [];
  } else {
    portfolioGames = await buildPortfolioGames(sources, user.id, pipeline);
  }

  if (isCompleteSync && syncProgress) {
    await updateSyncProgress(user.id, {
      phase: "complete",
      soloGamesLoaded: syncProgress.soloGamesLoaded,
      groupsTotal: syncProgress.groupsTotal,
      groupsProcessed: syncProgress.groupsTotal,
      gamesFoundSoFar: portfolioGames.length,
      updatedAt: new Date().toISOString(),
    });
  }

  const soloCount = sources.filter((s) => !s.isGroupGame).length;

  const resolvedSyncProgress: SyncProgress | undefined = options?.soloOnly
    ? {
        phase: "verifying_groups",
        soloGamesLoaded: portfolioGames.length,
        groupsTotal: membershipsTotal,
        groupsProcessed: 0,
        gamesFoundSoFar: portfolioGames.length,
      }
    : syncProgress
      ? {
          ...syncProgress,
          soloGamesLoaded: soloCount,
          gamesFoundSoFar:
            groupChunk?.isComplete
              ? portfolioGames.length
              : syncProgress.gamesFoundSoFar,
          phase: groupChunk?.isComplete ? "complete" : syncProgress.phase,
        }
      : groupChunk?.isComplete
        ? {
            phase: "complete",
            soloGamesLoaded: soloCount,
            groupsTotal: membershipsTotal,
            groupsProcessed: membershipsTotal,
            gamesFoundSoFar: portfolioGames.length,
          }
        : undefined;

  const groupSyncStatus = options?.soloOnly
    ? "syncing"
    : isChunkedSync
      ? "syncing"
      : groupFetch.failed > 0
        ? "partial"
        : "complete";

  console.log(
    "FINAL GAME COUNT:",
    portfolioGames.length,
    chunkGames ? `chunkDelta=${chunkGames.length}` : "full",
    "FINAL VISIT SUM:",
    portfolioGames.reduce((sum, g) => sum + Number(g.visits), 0)
  );
  console.log(
    `[roblox] profile ${username}: ${portfolioGames.length} games built, ` +
      `groupSync=${groupSyncStatus}, chunk=${groupChunk?.index ?? "full"}`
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
    lastUpdated:
      groupSyncStatus === "complete" ? new Date().toISOString() : "",
    cached: false,
    apiError: false,
    groupSyncStatus,
    groupChunkNext: groupChunk?.next ?? null,
    groupChunksTotal: groupChunk?.total,
    chunkGames,
    syncProgress: resolvedSyncProgress,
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
  await cacheDelete(roleFilterCacheKey(userId));
  await cacheDelete(syncProgressCacheKey(userId));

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
  if (username) {
    const { fetchCompletePortfolioGames } = await import(
      "./portfolio-chunk-sync"
    );
    return fetchCompletePortfolioGames(username);
  }

  const pipeline: PipelineOptions = {
    skipCache: true,
  };
  const { sources } = await getAllGameSources(userId, pipeline);
  return buildPortfolioGames(sources, userId, pipeline);
}

export async function buildPortfolioProfile(
  username: string,
  theme?: Partial<ProfileTheme>,
  options?: {
    skipCache?: boolean;
    quick?: boolean;
    groupChunkIndex?: number;
    groupChunkSize?: number;
  }
): Promise<PortfolioProfile | null> {
  const cacheKey = `portfolio:v7:${username.toLowerCase()}`;

  if (options?.quick) {
    return fetchFreshProfile(username, theme, { soloOnly: true });
  }

  const isChunked = options?.groupChunkIndex !== undefined;
  const forceRefresh = Boolean(options?.skipCache) || ROBLOX_FETCH_NO_STORE;
  const useFresh = forceRefresh || isChunked;

  if (forceRefresh && !isChunked) {
    await cacheDelete(cacheKey);
    await cacheDelete(`portfolio:v6:${username.toLowerCase()}`);
    await cacheDelete(`portfolio:v5:${username.toLowerCase()}`);
  }

  if (isChunked && options.groupChunkIndex === 0) {
    if (forceRefresh) {
      await cacheDelete(cacheKey);
    } else {
      // Reuse a finished scan instead of re-crawling every group on each page view.
      const done = await cacheGet<PortfolioProfile>(cacheKey);
      if (done && done.groupSyncStatus === "complete" && done.games?.length) {
        return { ...done, cached: true, groupChunkNext: null };
      }
    }
  }

  try {
    if (isChunked || useFresh) {
      const data = await fetchFreshProfile(username, theme, {
        skipCache: forceRefresh,
        groupChunkIndex: options?.groupChunkIndex,
        groupChunkSize: options?.groupChunkSize,
      });
      if (!data) return null;

      if (data.groupSyncStatus === "complete") {
        await cacheSet(cacheKey, data, PORTFOLIO_CACHE_TTL);
        console.log(
          `[roblox] cached complete profile for ${username}: ${data.games.length} games`
        );
      }

      return data;
    }

    const { data, cached } = await cacheGetOrSet(cacheKey, () =>
      fetchFreshProfile(username, theme)
    );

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
        syncProgress: {
          phase: "verifying_groups",
          soloGamesLoaded: soloFallback.games.length,
          groupsTotal: 0,
          groupsProcessed: 0,
          gamesFoundSoFar: soloFallback.games.length,
        },
        apiError: true,
      };
    }

    return null;
  }
}
