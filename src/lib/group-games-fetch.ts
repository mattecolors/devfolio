import type { RobloxGame } from "@/types";
import {
  fetchJsonWithRetry,
  GROUP_BATCH_DELAY_MS,
  GROUP_BATCH_SIZE,
  runThrottledBatches,
} from "./roblox-http";

const MAX_GAME_PAGES = 100;

export interface GroupRoleEntry {
  group: { id: number; name: string };
  role: { id: number; name: string; rank: number };
}

interface GamesPageResponse {
  data: RobloxGame[];
  nextPageCursor?: string | null;
}

function normalizeRobloxGame(raw: RobloxGame): RobloxGame {
  const rootPlaceId = raw.rootPlaceId ?? raw.rootPlace?.id ?? 0;
  return { ...raw, rootPlaceId };
}

/** Fetch all public games for one group, with per-page retry. */
export async function fetchSingleGroupGames(
  groupId: number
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

    const url = `https://games.roblox.com/v2/groups/${groupId}/gamesV2?${params}`;
    const { data: res } = await fetchJsonWithRetry<GamesPageResponse>(url);
    const pageGames = (res.data ?? []).map(normalizeRobloxGame);
    allGames.push(...pageGames);

    if (pageGames.length === 0) break;

    cursor = res.nextPageCursor ?? undefined;
    pages++;
  } while (cursor && pages < MAX_GAME_PAGES);

  return allGames;
}

export interface GroupGamesFetchResult {
  entry: GroupRoleEntry;
  games: RobloxGame[];
  succeeded: boolean;
  error?: string;
  pagesFetched: number;
}

export interface ThrottledGroupFetchSummary {
  results: GroupGamesFetchResult[];
  totalGroups: number;
  succeeded: number;
  failed: number;
}

export async function fetchGroupGamesThrottled(
  groups: GroupRoleEntry[],
  options?: { batchSize?: number; delayMs?: number }
): Promise<ThrottledGroupFetchSummary> {
  const batchSize = options?.batchSize ?? GROUP_BATCH_SIZE;
  const delayMs = options?.delayMs ?? GROUP_BATCH_DELAY_MS;

  const results = await runThrottledBatches(
    groups,
    batchSize,
    delayMs,
    async (entry): Promise<GroupGamesFetchResult> => {
      try {
        const games = await fetchSingleGroupGames(entry.group.id);
        return {
          entry,
          games,
          succeeded: true,
          pagesFetched: 1,
        };
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error(
          `[group-games] fetch failed groupId=${entry.group.id} (${entry.group.name}):`,
          message
        );
        return {
          entry,
          games: [],
          succeeded: false,
          error: message,
          pagesFetched: 0,
        };
      }
    }
  );

  const failed = results.filter((r) => !r.succeeded).length;

  return {
    results,
    totalGroups: groups.length,
    succeeded: groups.length - failed,
    failed,
  };
}
