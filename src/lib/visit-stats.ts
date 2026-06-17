import type { PortfolioGame } from "@/types";

/** Safely add visit counts (Roblox visits fit in JS number but we avoid NaN). */
export function addVisits(a: number, b: number): number {
  const sum = (Number(a) || 0) + (Number(b) || 0);
  return Number.isFinite(sum) ? sum : 0;
}

export function resolveGameVisits(
  statVisits: number | undefined,
  placeVisits: number | undefined
): number {
  const stat = Number(statVisits) || 0;
  const place = Number(placeVisits) || 0;
  return Math.max(stat, place);
}

export function buildPortfolioStats(games: PortfolioGame[], label = "profile") {
  console.log(
    `[roblox] buildStats (${label}): summing ${games.length} games before aggregation`
  );

  if (games.length > 0) {
    const sample = games.slice(0, 8).map((g) => ({
      title: g.title,
      universeId: g.universeId,
      visits: g.visits,
    }));
    console.log(`[roblox] buildStats (${label}) sample:`, sample);

    const top = [...games]
      .sort((a, b) => b.visits - a.visits)
      .slice(0, 5)
      .map((g) => ({ title: g.title, visits: g.visits }));
    console.log(`[roblox] buildStats (${label}) top by visits:`, top);
  }

  const totalVisits = games.reduce((sum, g) => addVisits(sum, g.visits), 0);
  const livePlayers = games.reduce((sum, g) => sum + g.concurrent, 0);
  const ratings = games
    .map((g) => {
      const total = g.likes + g.dislikes;
      return total > 0 ? (g.likes / total) * 100 : 0;
    })
    .filter((r) => r > 0);
  const avgRating =
    ratings.length > 0
      ? Math.round(ratings.reduce((a, b) => a + b, 0) / ratings.length)
      : 0;

  console.log(
    `[roblox] Total games found: ${games.length}, Total visits: ${totalVisits}`
  );

  return {
    totalVisits,
    totalGames: games.length,
    avgRating,
    livePlayers,
  };
}
