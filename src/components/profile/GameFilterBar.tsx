"use client";

import { cn } from "@/lib/utils";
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
  { value: "visits-desc", label: "Visits ↓" },
  { value: "visits-asc", label: "Visits ↑" },
  { value: "rating", label: "Rating" },
  { value: "concurrent", label: "Concurrent" },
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

function Pill({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-colors duration-150",
        active
          ? "bg-accent text-accent-text"
          : "bg-surface-subtle text-content-2 hover:text-content-1"
      )}
    >
      {children}
    </button>
  );
}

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
        <input
          type="search"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search games..."
          className="h-9 px-3 rounded-lg bg-surface-subtle border border-line text-sm text-content-1 placeholder:text-content-3 focus:outline-none focus:border-content-3 w-full sm:max-w-[200px]"
        />

        <label className="flex items-center gap-2 text-xs text-content-2 cursor-pointer shrink-0">
          <input
            type="checkbox"
            checked={includeGroupGames}
            onChange={(e) => onIncludeGroupGamesChange(e.target.checked)}
            className="rounded border-line accent-accent"
          />
          Include group games
        </label>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 scrollbar-none">
        <span className="text-xs text-content-3 self-center shrink-0 mr-1">Sort</span>
        {SORT_OPTIONS.map((opt) => (
          <Pill
            key={opt.value}
            active={sort === opt.value}
            onClick={() => onSortChange(opt.value)}
          >
            {opt.label}
          </Pill>
        ))}
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 scrollbar-none">
        <span className="text-xs text-content-3 self-center shrink-0 mr-1">Filter</span>
        {FILTER_OPTIONS.map((opt) => (
          <Pill
            key={opt.value}
            active={filter === opt.value}
            onClick={() => onFilterChange(opt.value)}
          >
            {opt.label}
          </Pill>
        ))}
      </div>
    </div>
  );
}
