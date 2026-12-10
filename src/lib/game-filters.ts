import type { PortfolioGame } from "@/types";
import { getLikeRatio } from "@/lib/utils";

export type SortOption =
  | "visits-desc"
  | "visits-asc"
  | "rating"
  | "concurrent"
  | "newest"
  | "oldest";

export type FilterOption =
  | "all"
  | "solo"
  | "group"
  | "private"
  | "verified";

export function filterAndSortGames(
  games: PortfolioGame[],
  options: {
    sort: SortOption;
    filter: FilterOption;
    search: string;
    includeGroupGames: boolean;
  }
): PortfolioGame[] {
  let result = [...games];

  if (!options.includeGroupGames) {
    result = result.filter((g) => !g.isGroupGame);
  }

  if (options.search.trim()) {
    const q = options.search.toLowerCase();
    result = result.filter((g) => g.title.toLowerCase().includes(q));
  }

  switch (options.filter) {
    case "solo":
      result = result.filter((g) => g.isSolo);
      break;
    case "group":
      result = result.filter((g) => g.isGroupGame);
      break;
    case "private":
      result = result.filter((g) => g.isPrivate);
      break;
    case "verified":
      result = result.filter((g) => g.verificationStatus === "verified");
      break;
  }

  switch (options.sort) {
    case "visits-desc":
      result.sort((a, b) => b.visits - a.visits);
      break;
    case "visits-asc":
      result.sort((a, b) => a.visits - b.visits);
      break;
    case "rating":
      result.sort(
        (a, b) =>
          getLikeRatio(b.likes, b.dislikes) - getLikeRatio(a.likes, a.dislikes)
      );
      break;
    case "concurrent":
      result.sort((a, b) => b.concurrent - a.concurrent);
      break;
    case "newest":
      result.sort((a, b) => {
        const da = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const db = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return db - da || b.visits - a.visits;
      });
      break;
    case "oldest":
      result.sort((a, b) => {
        const da = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const db = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return (da || Infinity) - (db || Infinity) || b.visits - a.visits;
      });
      break;
  }

  return result;
}
