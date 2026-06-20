import { prisma } from "@/lib/prisma";
import { cacheGet, cacheSet, cacheDelete } from "@/lib/cache";
import { syncGamesFromRoblox } from "@/lib/game-sync";

const BLACKLIST_CACHE_KEY = "group-blacklists:v1";
const BLACKLIST_CACHE_TTL = 60;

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

export async function queueResyncForGroup(groupId: string): Promise<number> {
  const games = await prisma.game.findMany({
    where: { groupId },
    select: { userId: true },
    distinct: ["userId"],
  });

  const userIds = games.map((g) => g.userId);
  if (userIds.length === 0) return 0;

  const users = await prisma.user.findMany({
    where: { id: { in: userIds } },
    select: { id: true, robloxId: true, robloxUsername: true },
  });

  void (async () => {
    for (const user of users) {
      try {
        await syncGamesFromRoblox(user.id, user.robloxId, user.robloxUsername, {
          force: true,
        });
        await new Promise((r) => setTimeout(r, 2000));
      } catch (err) {
        console.error(`[blacklist] resync failed userId=${user.id}:`, err);
      }
    }
  })();

  return users.length;
}
