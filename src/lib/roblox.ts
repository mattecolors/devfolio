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

const ROBLOX_HEADERS = {
  Accept: "application/json",
};

const MAX_GAME_PAGES = 100;
const GROUP_FETCH_CONCURRENCY = 8;

/** TEMP: force fresh Roblox API responses while debugging stale totals */
const ROBLOX_FETCH_NO_STORE = true;

interface PipelineOptions {
  skipCache?: boolean;
  debugUsername?: string;
}

interface RobloxFetchOptions {
  noStore?: boolean;
}

async function runBatched<T, R>(
  items: T[],
  batchSize: number,
  fn: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = [];
  for (let i = 0; i < items.length; i += batchSize) {
    const batch = items.slice(i, i + batchSize);
    const batchResults = await Promise.all(batch.map(fn));
    results.push(...batchResults);
  }
  return results;
}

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

async function robloxFetch<T>(
  url: string,
  options?: RobloxFetchOptions
): Promise<T> {
  const res = await fetch(url, {
    headers: ROBLOX_HEADERS,
    cache: "no-store",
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
  groupName?: string,
  options?: RobloxFetchOptions
): Promise<RobloxGame[]> {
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
      `https://games.roblox.com/v2/groups/${groupId}/gamesV2?${params}`,
      options
    );
    const pageGames = (res.data ?? []).map(normalizeRobloxGame);
    allGames.push(...pageGames);

    debugLog(debugUsername, "group games page", {
      groupId,
      groupName,
      page: pages + 1,
      dataLength: pageGames.length,
      nextPageCursor: res.nextPageCursor ?? null,
    });

    if (pageGames.length === 0) break;

    cursor = res.nextPageCursor ?? undefined;
    pages++;
  } while (cursor && pages < MAX_GAME_PAGES);

  return allGames;
}

export async function getGroupGames(
  groupId: number,
  pipeline?: PipelineOptions & { groupName?: string }
): Promise<RobloxGame[]> {
  const cacheKey = `games:group:v5:${groupId}`;
  const skip = pipeline?.skipCache || ROBLOX_FETCH_NO_STORE;

  if (skip) {
    return fetchGroupGamesDirect(groupId, pipeline?.debugUsername, pipeline?.groupName, {
      noStore: true,
    });
  }

  const { data } = await cacheGetOrSet(cacheKey, () =>
    fetchGroupGamesDirect(groupId, pipeline?.debugUsername, pipeline?.groupName)
  );
  return data;
}

async function getAllGameSources(
  userId: number,
  pipeline?: PipelineOptions
): Promise<GameSource[]> {
  const debugUsername = pipeline?.debugUsername;

  const [userGames, groupRoles] = await Promise.all([
    getUserGames(userId, pipeline),
    getUserGroupRoles(userId, pipeline),
  ]);

  debugLog(debugUsername, "solo user games count:", userGames.length);
  debugLog(debugUsername, "total groups checked:", groupRoles.length);

  const sources: GameSource[] = userGames.map((game) => ({
    game,
    isGroupGame: false,
  }));

  const seenIds = new Set(userGames.map((g) => g.id));

  // TEMP DISABLED — re-enable after basic totals are confirmed correct
  // Include ALL groups the user belongs to — no role-name or rank filtering.
  const groupsToFetch = groupRoles;

  debugLog(
    debugUsername,
    "groups to fetch (all memberships, verification disabled):",
    groupsToFetch.length,
    groupsToFetch.map((g) => `${g.group.name} (${g.role.name})`)
  );

  let groupsWithGames = 0;
  let groupGamesAdded = 0;

  const groupSources = await runBatched(
    groupsToFetch,
    GROUP_FETCH_CONCURRENCY,
    async (entry) => {
      try {
        const [groupGames, groupInfo] = await Promise.all([
          getGroupGames(entry.group.id, {
            ...pipeline,
            groupName: entry.group.name,
          }),
          getGroupInfo(entry.group.id),
        ]);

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

        const ownerId = groupInfo?.owner.userId ?? 0;
        const roleTrust = ROLE_VERIFICATION_ENABLED && groupInfo
          ? assessGroupRoleTrust({
              roleName: entry.role.name,
              roleRank: entry.role.rank,
              userId,
              groupOwnerId: ownerId,
            })
          : undefined;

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
        debugLog(debugUsername, "group fetch FAILED", {
          groupId: entry.group.id,
          groupName: entry.group.name,
          error: String(err),
        });
        return [] as GameSource[];
      }
    }
  );

  for (const batch of groupSources) {
    for (const source of batch) {
      if (!seenIds.has(source.game.id)) {
        seenIds.add(source.game.id);
        sources.push(source);
      }
    }
  }

  debugLog(debugUsername, "group summary", {
    groupsChecked: groupsToFetch.length,
    groupsWithNewGames: groupsWithGames,
    groupGamesAdded,
    finalMergedLength: sources.length,
  });

  console.log(
    "FINAL GAME COUNT:",
    sources.length,
    "FINAL VISIT SUM (sources, pre-stats):",
    sources.reduce((sum, s) => sum + Number(s.game.placeVisits ?? 0), 0)
  );
  console.log(`[roblox] total game sources for ${userId}: ${sources.length}`);
  return sources;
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
  options?: { retry?: boolean; skipCache?: boolean }
): Promise<PortfolioProfile | null> {
  const user = await getUserByUsername(username);
  if (!user) return null;

  const pipeline: PipelineOptions = {
    skipCache: options?.skipCache || ROBLOX_FETCH_NO_STORE,
    debugUsername: isDebugUser(username) ? username : undefined,
  };

  const countKey = `portfolio:gamecount:${username.toLowerCase()}`;
  const prevCount = await cacheGet<number>(countKey);

  const [avatarUrl, sources] = await Promise.all([
    getUserAvatar(user.id),
    getAllGameSources(user.id, pipeline),
  ]);

  debugLog(username, "sources before buildPortfolioGames:", sources.length);

  if (
    !options?.retry &&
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

  await cacheSet(countKey, sources.length, 30 * 60);

  const portfolioGames = await buildPortfolioGames(sources, user.id, pipeline);

  console.log(
    "FINAL GAME COUNT:",
    portfolioGames.length,
    "FINAL VISIT SUM:",
    portfolioGames.reduce((sum, g) => sum + Number(g.visits), 0)
  );
  console.log(
    `[roblox] profile ${username}: ${portfolioGames.length} games built, ` +
      `stats.totalGames will be ${portfolioGames.length}, ` +
      `stats.totalVisits will be ${portfolioGames.reduce((s, g) => s + g.visits, 0)}`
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

export async function invalidateUserGameCache(
  userId: number,
  username?: string
): Promise<void> {
  await cacheDelete(`games:user:v6:${userId}`);
  await cacheDelete(`games:user:v5:${userId}`);
  await cacheDelete(`groups:roles:${userId}`);

  if (username) {
    const slug = username.toLowerCase();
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
  const sources = await getAllGameSources(userId, pipeline);
  return buildPortfolioGames(sources, userId, pipeline);
}

export async function buildPortfolioProfile(
  username: string,
  theme?: Partial<ProfileTheme>,
  options?: { skipCache?: boolean }
): Promise<PortfolioProfile | null> {
  const cacheKey = `portfolio:v7:${username.toLowerCase()}`;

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

    console.log(
      "FINAL GAME COUNT:",
      data.games.length,
      "FINAL VISIT SUM:",
      data.games.reduce((sum, g) => sum + Number(g.visits), 0)
    );

    if (isDebugUser(username)) {
      debugLog(username, "buildPortfolioProfile returning", {
        gamesLength: data.games.length,
        totalGamesStat: data.stats.totalGames,
        totalVisitsStat: data.stats.totalVisits,
        cached,
        skipCache: options?.skipCache ?? false,
      });
    }

    return { ...data, cached };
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

    return null;
  }
}
