"use client";

import { Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { Segmented } from "@/components/ui/Segmented";
import { inputClass } from "@/components/ui/fields";
import type { FilterOption, SortOption } from "@/lib/game-filters";

interface GameFilterBarProps {
  sort: SortOption;
  filter: FilterOption;
  search: string;
  includeGroupGames: boolean;
  onSortChange: (sort: SortOption) => void;
  onFilterChange: (filter: FilterOption) => void;
  onSearchChange: (search: string) => void;
  onIncludeGroupGamesChange: (value: boolean) => void;
}

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "visits-desc", label: "Most visits" },
  { value: "visits-asc", label: "Fewest" },
  { value: "rating", label: "Rating" },
  { value: "concurrent", label: "Playing" },
  { value: "newest", label: "Newest" },
  { value: "oldest", label: "Oldest" },
];

const FILTER_OPTIONS: { value: FilterOption; label: string }[] = [
  { value: "all", label: "All" },
  { value: "solo", label: "Solo" },
  { value: "group", label: "Group" },
  { value: "private", label: "Private" },
  { value: "verified", label: "Verified" },
];

export function GameFilterBar({
  sort,
  filter,
  search,
  includeGroupGames,
  onSortChange,
  onFilterChange,
  onSearchChange,
  onIncludeGroupGamesChange,
}: GameFilterBarProps) {
  return (
    <div className="space-y-3 mb-6">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative flex-1 sm:max-w-xs">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-content-3 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search games"
            className={cn(inputClass, "h-10 pl-10 rounded-full")}
          />
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={includeGroupGames}
          onClick={() => onIncludeGroupGamesChange(!includeGroupGames)}
          className="inline-flex items-center gap-2.5 text-[13px] text-content-2 hover:text-content-1 transition-colors shrink-0"
        >
          <span
            className={cn(
              "relative w-9 h-5 rounded-full transition-colors duration-300",
              includeGroupGames ? "bg-accent" : "bg-surface-subtle border border-line"
            )}
          >
            <span
              className={cn(
                "absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform duration-300 ease-[cubic-bezier(0.34,1.4,0.64,1)]",
                includeGroupGames && "translate-x-4"
              )}
            />
          </span>
          Include group games
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Segmented value={sort} onChange={onSortChange} options={SORT_OPTIONS} size="sm" />
        <Segmented value={filter} onChange={onFilterChange} options={FILTER_OPTIONS} size="sm" />
      </div>
    </div>
  );
}
