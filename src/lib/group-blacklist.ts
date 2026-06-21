import { prisma } from "@/lib/prisma";
import { cacheGet, cacheSet, cacheDelete } from "@/lib/cache";
import { enqueueUserResyncs } from "@/lib/throttled-resync";

const BLACKLIST_CACHE_KEY = "group-blacklists:v1";
const BLACKLIST_CACHE_TTL = 60;
const GROUP_AFFECTED_CACHE_TTL = 90 * 24 * 3600;

function groupAffectedCacheKey(groupId: string) {
  return `group-blacklist-affected:${groupId}`;
}

export interface GroupBlacklistEntry {
  id: string;
  groupId: string;
  groupName: string;
  mode: "full_group" | "specific_roles";
  blockedRoleIds: number[];
  reason: string | null;
}

function parseBlockedRoleIds(raw: unknown): number[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((v) => Number(v)).filter((n) => Number.isFinite(n));
}

export async function getGroupBlacklists(): Promise<GroupBlacklistEntry[]> {
  const cached = await cacheGet<GroupBlacklistEntry[]>(BLACKLIST_CACHE_KEY);
  if (cached) return cached;

  const rows = await prisma.groupBlacklist.findMany({
    orderBy: { createdAt: "desc" },
  });

  const entries: GroupBlacklistEntry[] = rows.map((row) => ({
    id: row.id,
    groupId: row.groupId,
    groupName: row.groupName,
    mode: row.mode as "full_group" | "specific_roles",
    blockedRoleIds: parseBlockedRoleIds(row.blockedRoleIds),
    reason: row.reason,
  }));

  await cacheSet(BLACKLIST_CACHE_KEY, entries, BLACKLIST_CACHE_TTL);
  return entries;
}

export async function invalidateGroupBlacklistCache(): Promise<void> {
  await cacheDelete(BLACKLIST_CACHE_KEY);
}

export function isMembershipBlacklisted(
  groupId: number,
  roleId: number,
  blacklists: GroupBlacklistEntry[]
): boolean {
  const entry = blacklists.find((b) => b.groupId === String(groupId));
  if (!entry) return false;
  if (entry.mode === "full_group") return true;
  if (entry.mode === "specific_roles") {
    return entry.blockedRoleIds.includes(roleId);
  }
  return false;
}

export function parseRobloxGroupId(input: string): string | null {
  const trimmed = input.trim();
  if (/^\d+$/.test(trimmed)) return trimmed;
  const match = trimmed.match(/groups\/(\d+)/i);
  return match?.[1] ?? null;
}

export function filterGamesByFullGroupBlacklist<
  T extends { isGroupGame: boolean; groupId?: string | null },
>(games: T[], blacklists: GroupBlacklistEntry[]): T[] {
  const fullBlocked = new Set(
    blacklists.filter((b) => b.mode === "full_group").map((b) => b.groupId)
  );
  if (fullBlocked.size === 0) return games;
  return games.filter((g) => {
    if (!g.isGroupGame || !g.groupId) return true;
    return !fullBlocked.has(g.groupId);
  });
}

export async function filterBlacklistedGames<
  T extends { isGroupGame: boolean; groupId?: string | null },
>(games: T[]): Promise<T[]> {
  const blacklists = await getGroupBlacklists();
  return filterGamesByFullGroupBlacklist(games, blacklists);
}

async function rememberGroupAffectedUsers(
  groupId: string,
  userIds: string[]
): Promise<void> {
  if (userIds.length === 0) return;
  const key = groupAffectedCacheKey(groupId);
  const existing = (await cacheGet<string[]>(key)) ?? [];
  const merged = [...new Set([...existing, ...userIds])];
  await cacheSet(key, merged, GROUP_AFFECTED_CACHE_TTL);
}

async function getRememberedAffectedUsers(groupId: string): Promise<string[]> {
  return (await cacheGet<string[]>(groupAffectedCacheKey(groupId))) ?? [];
}

/** Remove persisted games and queue resyncs when a group is blacklisted. */
export async function applyGroupBlacklistEffects(
  groupId: string,
  _mode: "full_group" | "specific_roles"
): Promise<{ purged: number; queuedResyncs: number }> {
  const affected = await prisma.game.findMany({
    where: { groupId },
    select: { userId: true },
    distinct: ["userId"],
  });
  const affectedUserIds = affected.map((g) => g.userId);

  // Drop stale group games; background resync re-adds only qualifying roles.
  const result = await prisma.game.deleteMany({ where: { groupId } });
  const purged = result.count;

  if (affectedUserIds.length > 0) {
    await rememberGroupAffectedUsers(groupId, affectedUserIds);
  }

  const queuedResyncs = await queueResyncForGroup(groupId, affectedUserIds);
  return { purged, queuedResyncs };
}

export async function queueResyncForGroup(
  groupId: string,
  extraUserIds: string[] = []
): Promise<number> {
  const fromGames = await prisma.game.findMany({
    where: { groupId },
    select: { userId: true },
    distinct: ["userId"],
  });

  const remembered = await getRememberedAffectedUsers(groupId);
  const allUserIds = [
    ...new Set([
      ...fromGames.map((g) => g.userId),
      ...extraUserIds,
      ...remembered,
    ]),
  ];

  if (allUserIds.length === 0) return 0;

  const users = await prisma.user.findMany({
    where: { id: { in: allUserIds } },
    select: { id: true, robloxId: true, robloxUsername: true },
  });

  const jobs = users.map((u) => ({
    userId: u.id,
    robloxId: u.robloxId,
    robloxUsername: u.robloxUsername,
  }));

  // Defer so profile lookups and admin navigation aren't starved by resyncs.
  setTimeout(() => {
    enqueueUserResyncs(jobs);
  }, 15_000);

  return jobs.length;
}
