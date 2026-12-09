"use client";

import { useCallback, useState } from "react";
import Image from "next/image";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Eye, EyeOff, GripVertical, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { formatNumber, getLikeRatio, cn } from "@/lib/utils";
import {
  GameImportControls,
  type ImportGameItem,
} from "@/components/dashboard/GameImportControls";

export interface DashboardGame {
  id: string;
  universeId: string;
  placeId: string;
  title: string;
  thumbnailUrl: string | null;
  visits: number;
  likes: number;
  dislikes: number;
  concurrent: number;
  genre: string | null;
  isGroupGame: boolean;
  groupName: string | null;
  verificationStatus: string;
  isVisible: boolean;
  isPrivate: boolean;
  sortOrder: number;
  lastSynced: string;
}

interface GamesManagerProps {
  initialGames: DashboardGame[];
}

function SortableGameRow({
  game,
  onToggleVisibility,
}: {
  game: DashboardGame;
  onToggleVisibility: (id: string, visible: boolean) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({ id: game.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const ratio = getLikeRatio(game.likes, game.dislikes);
  const isHidden = !game.isVisible;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "rounded-xl p-3 flex items-center gap-3 border transition-colors",
        isHidden
          ? "border-red-500/35 bg-red-500/[0.06]"
          : "surface-card border-line"
      )}
    >
      <button
        type="button"
        className="text-content-3 hover:text-content-2 cursor-grab active:cursor-grabbing shrink-0"
        {...attributes}
        {...listeners}
      >
        <GripVertical size={16} />
      </button>

      <div
        className={cn(
          "w-12 h-12 rounded-xl border overflow-hidden shrink-0 relative",
          isHidden
            ? "border-red-500/30 bg-red-500/10"
            : "bg-surface-subtle border-line"
        )}
      >
        {game.thumbnailUrl && !isHidden ? (
          <Image
            src={game.thumbnailUrl}
            alt=""
            fill
            className="object-cover"
            sizes="48px"
            unoptimized
          />
        ) : (
          <div
            className={cn(
              "w-full h-full flex items-center justify-center",
              isHidden ? "text-red-400/70" : "bg-zinc-700"
            )}
          >
            {isHidden ? <EyeOff size={18} /> : null}
          </div>
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <p
            className={cn(
              "font-medium text-sm truncate",
              isHidden ? "text-red-200/90" : "text-content-1"
            )}
          >
            {game.title}
          </p>
          {isHidden && (
            <span className="shrink-0 text-[10px] font-medium text-red-400 bg-red-500/15 px-2 py-0.5 rounded-full border border-red-500/30">
              Hidden from portfolio
            </span>
          )}
          {game.isPrivate && (
            <span className="shrink-0 text-[10px] font-medium text-warm bg-warm/10 px-2 py-0.5 rounded-full border border-warm/25">
              Roblox private
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 text-xs text-content-3 font-mono mt-0.5">
          <span>{formatNumber(game.visits)} visits</span>
          {ratio > 0 && <span>· {ratio}% liked</span>}
          {game.isGroupGame && game.groupName && (
            <span className="text-content-3">· {game.groupName}</span>
          )}
        </div>
        {game.verificationStatus === "verified" && (
          <span className="text-[10px] text-accent mt-1 inline-block">
            Verified ✓
          </span>
        )}
        {isHidden && (
          <p className="text-[10px] text-red-400/80 mt-1">
            Not shown publicly and excluded from visit totals
          </p>
        )}
      </div>

      <button
        type="button"
        onClick={() => onToggleVisibility(game.id, !game.isVisible)}
        className={cn(
          "p-2 rounded-xl transition-colors shrink-0",
          isHidden
            ? "text-red-400 bg-red-500/15 border border-red-500/30 hover:bg-red-500/25"
            : "text-content-3 hover:text-content-1 hover:bg-surface-subtle"
        )}
        title={
          game.isVisible
            ? "Hide from public portfolio"
            : "Show on public portfolio"
        }
      >
        {game.isVisible ? <Eye size={16} /> : <EyeOff size={16} />}
      </button>
    </div>
  );
}

export function GamesManager({ initialGames }: GamesManagerProps) {
  const [games, setGames] = useState(initialGames);
  const [syncing, setSyncing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const refreshGames = useCallback(async () => {
    const res = await fetch("/api/games");
    if (res.ok) {
      const data = await res.json();
      setGames(data.games);
    }
  }, []);

  const handleSync = async () => {
    setSyncing(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/sync", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Sync failed");
        return;
      }
      setMessage(
        `Synced ${data.gamesUpdated + data.gamesCreated} games (${data.gamesCreated} new)`
      );
      await refreshGames();
    } catch {
      setError("Network error");
    } finally {
      setSyncing(false);
    }
  };

  const handleToggleVisibility = async (id: string, isVisible: boolean) => {
    setGames((prev) =>
      prev.map((g) => (g.id === id ? { ...g, isVisible } : g))
    );
    await fetch(`/api/games/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isVisible }),
    });
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = games.findIndex((g) => g.id === active.id);
    const newIndex = games.findIndex((g) => g.id === over.id);
    const reordered = arrayMove(games, oldIndex, newIndex);
    setGames(reordered);

    await fetch("/api/games/reorder", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderedIds: reordered.map((g) => g.id) }),
    });
  };

  const soloGames = games.filter((g) => !g.isGroupGame);
  const groupGames = games.filter((g) => g.isGroupGame);
  const hiddenCount = games.filter((g) => !g.isVisible).length;

  const importItems: ImportGameItem[] = games.map((g) => ({
    id: g.id,
    title: g.title,
    thumbnailUrl: g.thumbnailUrl,
    isGroupGame: g.isGroupGame,
    groupName: g.groupName,
    visits: g.visits,
    isVisible: g.isVisible,
  }));

  const handleImportChange = (items: ImportGameItem[]) => {
    const byId = new Map(items.map((i) => [i.id, i.isVisible]));
    setGames((prev) =>
      prev.map((g) =>
        byId.has(g.id) ? { ...g, isVisible: byId.get(g.id)! } : g
      )
    );
    void fetch("/api/games/bulk-visibility", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        updates: items.map((i) => ({ id: i.id, isVisible: i.isVisible })),
      }),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-semibold text-[clamp(1.75rem,3.6vw,2.4rem)] tracking-[-0.04em] leading-tight text-content-1">
            My Games
          </h1>
          <p className="text-sm text-content-2 mt-1">
            <span className="font-medium text-content-1">{games.length}</span>{" "}
            {games.length === 1 ? "game" : "games"} synced · drag to reorder · hide games you
            don&apos;t want on your public portfolio
            {hiddenCount > 0 && (
              <span className="text-red-400">
                {" "}
                · {hiddenCount} hidden
              </span>
            )}
          </p>
        </div>
        <Button
          type="button"
          onClick={handleSync}
          disabled={syncing}
          className="gap-2"
        >
          <RefreshCw size={14} className={syncing ? "animate-spin" : ""} />
          {syncing ? "Syncing..." : "Sync from Roblox"}
        </Button>
      </div>

      {message && (
        <p className="text-sm text-accent bg-accent-subtle px-3 py-2 rounded-xl">
          {message}
        </p>
      )}
      {error && (
        <p className="text-sm text-red-500 bg-red-500/10 px-3 py-2 rounded-xl">
          {error}
        </p>
      )}

      <p className="text-xs text-content-3">
        Games are imported from your Roblox account and groups. You can hide
        games from your public page — hidden games stay in your library but
        won&apos;t appear or count toward stats. Games cannot be deleted or
        added manually.
      </p>

      {games.length > 0 && (
        <GameImportControls
          games={importItems}
          onChange={handleImportChange}
        />
      )}

      {games.length === 0 ? (
        <div className="surface-card p-8 text-center">
          <p className="text-content-2 text-sm mb-4">
            No games yet. Sync from Roblox to import your portfolio.
          </p>
          <Button type="button" onClick={handleSync} disabled={syncing}>
            Sync from Roblox
          </Button>
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          {soloGames.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xs text-content-3 uppercase tracking-wider">
                Solo games ({soloGames.length})
              </h2>
              <SortableContext
                items={soloGames.map((g) => g.id)}
                strategy={verticalListSortingStrategy}
              >
                <div className="space-y-2">
                  {soloGames.map((game) => (
                    <SortableGameRow
                      key={game.id}
                      game={game}
                      onToggleVisibility={handleToggleVisibility}
                    />
                  ))}
                </div>
              </SortableContext>
            </section>
          )}

          {groupGames.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xs text-content-3 uppercase tracking-wider">
                Group games ({groupGames.length})
              </h2>
              <SortableContext
                items={groupGames.map((g) => g.id)}
                strategy={verticalListSortingStrategy}
              >
                <div className="space-y-2">
                  {groupGames.map((game) => (
                    <SortableGameRow
                      key={game.id}
                      game={game}
                      onToggleVisibility={handleToggleVisibility}
                    />
                  ))}
                </div>
              </SortableContext>
            </section>
          )}
        </DndContext>
      )}
    </div>
  );
}
