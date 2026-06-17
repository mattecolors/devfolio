import { NextResponse } from "next/server";
import {
  ROLE_VERIFICATION_ENABLED,
  shouldIncludeGroupGames,
} from "@/lib/group-roles";
import { fetchGroupGamesThrottled } from "@/lib/group-games-fetch";

export const maxDuration = 60;

async function fetchGroupOwnerId(groupId: number): Promise<number> {
  try {
    const res = await fetch(`https://groups.roblox.com/v1/groups/${groupId}`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    if (!res.ok) return 0;
    const data = (await res.json()) as { owner?: { userId?: number } };
    return data.owner?.userId ?? 0;
  } catch {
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
  const ownerIds = new Map<number, number>();

  for (const entry of groupEntries) {
    if (!ownerIds.has(entry.group.id)) {
      ownerIds.set(entry.group.id, await fetchGroupOwnerId(entry.group.id));
    }
  }

  const qualifyingEntries = groupEntries.filter((entry) =>
    shouldIncludeGroupGames({
      userId,
      groupOwnerId: ownerIds.get(entry.group.id) ?? 0,
      roleName: entry.role.name,
      roleRank: entry.role.rank,
    })
  );

  const roleFilterLog = groupEntries.map((entry) => ({
    groupId: entry.group.id,
    groupName: entry.group.name,
    roleName: entry.role.name,
    roleRank: entry.role.rank,
    groupOwnerId: ownerIds.get(entry.group.id) ?? 0,
    qualifies: shouldIncludeGroupGames({
      userId,
      groupOwnerId: ownerIds.get(entry.group.id) ?? 0,
      roleName: entry.role.name,
      roleRank: entry.role.rank,
    }),
  }));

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
    note: "Group fetch uses throttled batches + role verification filter",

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
