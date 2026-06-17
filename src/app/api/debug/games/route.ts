import { NextResponse } from "next/server";
import { ROLE_VERIFICATION_ENABLED } from "@/lib/group-roles";

export const maxDuration = 60;

interface PageLogEntry {
  page: number;
  requestedUrl: string;
  gamesInThisPage: number;
  nextPageCursorReceived: string | null | undefined;
  cursorIsTruthy: boolean;
}

interface GroupLogEntry {
  groupId: number;
  groupName: string;
  roleName: string;
  roleRank: number;
  fetchSucceeded: boolean;
  gamesReturned: number;
  error?: string;
  pagesFetched: number;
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

  // --- User solo games pagination (exact instrumentation requested) ---
  let allGames: { id: number; name: string; placeVisits?: number; visits?: number }[] =
    [];
  let cursor = "";
  let pageCount = 0;
  const pageLog: PageLogEntry[] = [];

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

  // --- Group games fetch (full instrumentation, no role filtering) ---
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

  const groupLog: GroupLogEntry[] = [];
  const seenUniverseIds = new Set(allGames.map((g) => g.id));
  let groupGamesAdded = 0;

  for (const entry of groupsData.data ?? []) {
    try {
      let groupGames: { id: number }[] = [];
      let groupCursor = "";
      let groupPages = 0;

      do {
        groupPages++;
        const groupUrl = `https://games.roblox.com/v2/groups/${entry.group.id}/gamesV2?accessFilter=Public&limit=50${groupCursor ? `&cursor=${encodeURIComponent(groupCursor)}` : ""}`;
        const groupRes = await fetch(groupUrl, { cache: "no-store" });
        if (!groupRes.ok) {
          throw new Error(`HTTP ${groupRes.status}`);
        }
        const groupPage = (await groupRes.json()) as {
          data?: { id: number }[];
          nextPageCursor?: string | null;
        };
        groupGames = [...groupGames, ...(groupPage.data || [])];
        groupCursor = groupPage.nextPageCursor || "";
        if (!(groupPage.data?.length)) break;
      } while (groupCursor && groupPages < 20);

      const newCount = groupGames.filter((g) => !seenUniverseIds.has(g.id)).length;
      groupGames.forEach((g) => seenUniverseIds.add(g.id));
      groupGamesAdded += newCount;

      groupLog.push({
        groupId: entry.group.id,
        groupName: entry.group.name,
        roleName: entry.role.name,
        roleRank: entry.role.rank,
        fetchSucceeded: true,
        gamesReturned: groupGames.length,
        pagesFetched: groupPages,
      });
    } catch (err) {
      groupLog.push({
        groupId: entry.group.id,
        groupName: entry.group.name,
        roleName: entry.role.name,
        roleRank: entry.role.rank,
        fetchSucceeded: false,
        gamesReturned: 0,
        pagesFetched: 0,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  const groupsWithGames = groupLog.filter((g) => g.gamesReturned > 0).length;
  const groupsFailed = groupLog.filter((g) => !g.fetchSucceeded).length;

  return NextResponse.json({
    username,
    userId,
    roleVerificationEnabledInCodebase: ROLE_VERIFICATION_ENABLED,
    note: "Group fetch below uses NO role filtering — every membership is queried",

    userSoloGames: {
      totalPagesActuallyFetched: pageCount,
      totalGamesAccumulated: allGames.length,
      pageByPageLog: pageLog,
      totalVisitsRaw: allGames.reduce(
        (sum, g) => sum + (g.visits || g.placeVisits || 0),
        0
      ),
    },

    groupGames: {
      totalGroupsMemberships: groupLog.length,
      groupsFetchSucceeded: groupLog.length - groupsFailed,
      groupsFetchFailed: groupsFailed,
      groupsWithAtLeastOneGame: groupsWithGames,
      uniqueGamesAddedBeyondSolo: groupGamesAdded,
      mergedTotalUniqueGames: seenUniverseIds.size,
      perGroupLog: groupLog,
    },
  });
}
