"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

export interface ImportGameItem {
  id: string;
  title: string;
  thumbnailUrl: string | null;
  isGroupGame: boolean;
  groupName: string | null;
  visits: number;
  isVisible: boolean;
}

type GameTypeFilter = "all" | "solo" | "group";

interface GameImportControlsProps {
  games: ImportGameItem[];
  onChange: (games: ImportGameItem[]) => void;
  className?: string;
}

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
        "shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-colors",
        active
          ? "bg-accent text-accent-text"
          : "bg-surface-subtle text-content-2 hover:text-content-1"
      )}
    >
      {children}
    </button>
  );
}

export function GameImportControls({
  games,
  onChange,
  className,
}: GameImportControlsProps) {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<GameTypeFilter>("all");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return games.filter((g) => {
      if (typeFilter === "solo" && g.isGroupGame) return false;
      if (typeFilter === "group" && !g.isGroupGame) return false;
      if (q && !g.title.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [games, search, typeFilter]);

  const allFilteredVisible = filtered.length > 0 && filtered.every((g) => g.isVisible);
  const noneFilteredVisible = filtered.length > 0 && filtered.every((g) => !g.isVisible);

  const toggleAllFiltered = (visible: boolean) => {
    const ids = new Set(filtered.map((g) => g.id));
    onChange(games.map((g) => (ids.has(g.id) ? { ...g, isVisible: visible } : g)));
  };

  const toggleOne = (id: string) => {
    onChange(
      games.map((g) => (g.id === id ? { ...g, isVisible: !g.isVisible } : g))
    );
  };

  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search games..."
          className="h-9 px-3 rounded-lg bg-surface-subtle border border-line text-sm text-content-1 placeholder:text-content-3 focus:outline-none focus:border-content-3 w-full sm:max-w-[220px]"
        />
        <div className="flex gap-2">
          <Pill active={typeFilter === "all"} onClick={() => setTypeFilter("all")}>
            All
          </Pill>
          <Pill active={typeFilter === "solo"} onClick={() => setTypeFilter("solo")}>
            Solo
          </Pill>
          <Pill active={typeFilter === "group"} onClick={() => setTypeFilter("group")}>
            Group
          </Pill>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => toggleAllFiltered(true)}
          disabled={allFilteredVisible || filtered.length === 0}
          className="text-xs text-accent hover:underline disabled:opacity-40 disabled:no-underline"
        >
          Select all{filtered.length < games.length ? " (filtered)" : ""}
        </button>
        <span className="text-content-3">·</span>
        <button
          type="button"
          onClick={() => toggleAllFiltered(false)}
          disabled={noneFilteredVisible || filtered.length === 0}
          className="text-xs text-content-2 hover:text-content-1 disabled:opacity-40"
        >
          Deselect all{filtered.length < games.length ? " (filtered)" : ""}
        </button>
        <span className="text-xs text-content-3 ml-auto">
          {games.filter((g) => g.isVisible).length}/{games.length} selected
        </span>
      </div>

      <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
        {filtered.length === 0 ? (
          <p className="text-sm text-content-3 text-center py-6">No games match your filters</p>
        ) : (
          filtered.map((game) => (
            <label
              key={game.id}
              className={cn(
                "flex items-center gap-3 rounded-xl p-3 border cursor-pointer transition-colors",
                game.isVisible
                  ? "surface-card border-line"
                  : "border-line bg-surface-subtle/50 opacity-75"
              )}
            >
              <input
                type="checkbox"
                checked={game.isVisible}
                onChange={() => toggleOne(game.id)}
                className="rounded border-line accent-accent shrink-0"
              />
              <div className="w-10 h-10 rounded-lg border border-line overflow-hidden relative shrink-0 bg-surface-subtle">
                {game.thumbnailUrl ? (
                  <Image src={game.thumbnailUrl} alt="" fill className="object-cover" sizes="40px" unoptimized />
                ) : null}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-content-1 truncate">{game.title}</p>
                <p className="text-xs text-content-3">
                  {game.isGroupGame ? game.groupName ?? "Group" : "Solo"}
                </p>
              </div>
            </label>
          ))
        )}
      </div>
    </div>
  );
}
