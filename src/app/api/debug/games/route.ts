import { NextResponse } from "next/server";
import {
  ROLE_VERIFICATION_ENABLED,
  shouldIncludeGroupGames,
  needsOwnerLookup,
} from "@/lib/group-roles";
import { fetchGroupGamesThrottled } from "@/lib/group-games-fetch";
import { fetchJsonWithRetry, sleep } from "@/lib/roblox-http";

export const maxDuration = 60;

async function fetchGroupOwnerId(groupId: number): Promise<number> {
  try {
    const { data } = await fetchJsonWithRetry<{
      owner?: { userId?: number };
    }>(`https://groups.roblox.com/v1/groups/${groupId}`);
    return data.owner?.userId ?? 0;
  } catch (err) {
    console.error(`[debug] owner lookup failed groupId=${groupId}:`, err);
    return 0;
  }
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const username = searchParams.get("username") || "zump4";

  const userRes = await fetch("https://users.roblox.com/v1/usernames/users", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ usernames: [username], excludeBannedUsers: false }),
    cache: "no-store",
  });

  const userRawStatus = userRes.status;
  const userData = (await userRes.json()) as {
    data?: { id: number; name: string; displayName: string }[];
  };

  if (!userData.data?.length) {
    return NextResponse.json({
      error: "user not found",
      username,
      userLookupStatus: userRawStatus,
      raw: userData,
    });
  }

  const userId = userData.data[0].id;

  let allGames: { id: number; placeVisits?: number; visits?: number }[] = [];
  let cursor = "";
  let pageCount = 0;
  const pageLog: {
    page: number;
    requestedUrl: string;
    gamesInThisPage: number;
    nextPageCursorReceived: string | null;
    cursorIsTruthy: boolean;
  }[] = [];

  do {
    pageCount++;
    const url = `https://games.roblox.com/v2/users/${userId}/games?sortOrder=Asc&limit=50${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`;
    const res = await fetch(url, { cache: "no-store" });
    const data = (await res.json()) as {
      data?: typeof allGames;
      nextPageCursor?: string | null;
    };

    pageLog.push({
      page: pageCount,
      requestedUrl: url,
      gamesInThisPage: data.data?.length || 0,
      nextPageCursorReceived: data.nextPageCursor ?? null,
      cursorIsTruthy: !!data.nextPageCursor,
    });

    allGames = [...allGames, ...(data.data || [])];
    cursor = data.nextPageCursor || "";
  } while (cursor && pageCount < 20);

  const groupsRes = await fetch(
    `https://groups.roblox.com/v1/users/${userId}/groups/roles`,
    { cache: "no-store" }
  );
  const groupsData = (await groupsRes.json()) as {
    data?: {
      group: { id: number; name: string };
      role: { id: number; name: string; rank: number };
    }[];
  };

  const groupEntries = groupsData.data ?? [];
  const qualifyingEntries: typeof groupEntries = [];
  const roleFilterLog: {
    groupId: number;
    groupName: string;
    roleName: string;
    roleRank: number;
    groupOwnerId: number;
    qualifies: boolean;
    ownerLookupNeeded: boolean;
  }[] = [];

  const ownerIds = new Map<number, number>();

  console.log(`[debug] starting role verification for ${groupEntries.length} groups`);

  try {
    for (const entry of groupEntries) {
      const groupId = entry.group.id;
      const groupName = entry.group.name;
      console.log(`Processing group: ${groupId} ${groupName}`);

      let qualifies = false;
      let ownerId = 0;
      const ownerLookupNeeded = needsOwnerLookup(
        entry.role.name,
        entry.role.rank
      );

      try {
        if (ownerLookupNeeded) {
          ownerId = ownerIds.get(groupId) ?? (await fetchGroupOwnerId(groupId));
          ownerIds.set(groupId, ownerId);
          await sleep(400);
        }

        qualifies = shouldIncludeGroupGames({
          userId,
          groupOwnerId: ownerId,
          roleName: entry.role.name,
          roleRank: entry.role.rank,
        });

        if (qualifies) qualifyingEntries.push(entry);
      } catch (groupErr) {
        console.error(`[debug] error on group ${groupId}:`, groupErr);
      }

      console.log(`Finished group: ${groupId} included: ${qualifies}`);

      roleFilterLog.push({
        groupId,
        groupName,
        roleName: entry.role.name,
        roleRank: entry.role.rank,
        groupOwnerId: ownerId,
        qualifies,
        ownerLookupNeeded,
      });
    }
  } catch (err) {
    console.error("[debug] role verification loop failed:", err);
  }

  const seenUniverseIds = new Set(allGames.map((g) => g.id));
  let groupGamesAdded = 0;

  const { results, succeeded, failed } =
    await fetchGroupGamesThrottled(qualifyingEntries);

  const perGroupLog = results.map((r) => {
    const newCount = r.games.filter((g) => !seenUniverseIds.has(g.id)).length;
    r.games.forEach((g) => seenUniverseIds.add(g.id));
    groupGamesAdded += newCount;

    return {
      groupId: r.entry.group.id,
      groupName: r.entry.group.name,
      roleName: r.entry.role.name,
      roleRank: r.entry.role.rank,
      fetchSucceeded: r.succeeded,
      gamesReturned: r.games.length,
      newGamesBeyondSolo: newCount,
      pagesFetched: r.pagesFetched,
      error: r.error,
    };
  });

  const groupsWithGames = perGroupLog.filter((g) => g.gamesReturned > 0).length;

  return NextResponse.json({
    username,
    userId,
    roleVerificationEnabledInCodebase: ROLE_VERIFICATION_ENABLED,
    throttling: { batchSize: 3, delayMs: 600, retries: "exponential up to 3" },
    note: "Group fetch uses throttled batches + per-group role verification",

    userSoloGames: {
      totalPagesActuallyFetched: pageCount,
      totalGamesAccumulated: allGames.length,
      pageByPageLog: pageLog,
      totalVisitsRaw: allGames.reduce(
        (sum, g) => sum + (g.visits || g.placeVisits || 0),
        0
      ),
    },

    roleFilter: {
      totalGroupsMemberships: groupEntries.length,
      qualifyingGroups: qualifyingEntries.length,
      excludedGroups: groupEntries.length - qualifyingEntries.length,
      ownerLookupsPerformed: ownerIds.size,
      perGroupLog: roleFilterLog,
    },

    groupGames: {
      totalGroupsMemberships: groupEntries.length,
      qualifyingGroupsFetched: qualifyingEntries.length,
      groupsFetchSucceeded: succeeded,
      groupsFetchFailed: failed,
      groupsWithAtLeastOneGame: groupsWithGames,
      uniqueGamesAddedBeyondSolo: groupGamesAdded,
      mergedTotalUniqueGames: seenUniverseIds.size,
      perGroupLog,
    },
  });
}
