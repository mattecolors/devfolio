import type { PortfolioGame } from "@/types";
import { buildPortfolioProfile } from "@/lib/roblox";

function mergePortfolioGames(
  base: PortfolioGame[],
  additions: PortfolioGame[]
): PortfolioGame[] {
  const map = new Map(base.map((g) => [g.universeId, g]));
  for (const game of additions) {
    map.set(game.universeId, game);
  }
  return [...map.values()].sort((a, b) => b.visits - a.visits);
}

const MAX_CHUNKS = 30;

/**
 * Server-side full portfolio fetch using the same chunked pipeline as
 * /preview/[username] (quick solo → group chunks with throttling + role filter).
 */
export async function fetchCompletePortfolioGames(
  username: string
): Promise<PortfolioGame[]> {
  const quick = await buildPortfolioProfile(username, undefined, {
    quick: true,
    skipCache: true,
  });

  if (!quick) {
    throw new Error(`Roblox user not found: ${username}`);
  }

  let merged = quick.games;
  let chunk = 0;
  let guard = 0;

  while (guard < MAX_CHUNKS) {
    guard++;

    const chunkData = await buildPortfolioProfile(username, undefined, {
      skipCache: chunk === 0,
      groupChunkIndex: chunk,
    });

    if (!chunkData) break;

    if (chunkData.chunkGames?.length) {
      merged = mergePortfolioGames(merged, chunkData.chunkGames);
    }

    if (
      chunkData.groupSyncStatus === "complete" &&
      chunkData.games.length > 0
    ) {
      return chunkData.games;
    }

    if (
      chunkData.groupChunkNext === null ||
      chunkData.groupChunkNext === undefined
    ) {
      break;
    }

    chunk = chunkData.groupChunkNext;
  }

  return merged;
}
