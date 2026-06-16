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
import {
  Eye,
  EyeOff,
  GripVertical,
  RefreshCw,
  Plus,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { formatNumber, getLikeRatio } from "@/lib/utils";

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
  onDelete,
}: {
  game: DashboardGame;
  onToggleVisibility: (id: string, visible: boolean) => void;
  onDelete: (id: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({ id: game.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const ratio = getLikeRatio(game.likes, game.dislikes);

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="surface-card rounded-xl p-3 flex items-center gap-3"
    >
      <button
        type="button"
        className="text-content-3 hover:text-content-2 cursor-grab active:cursor-grabbing shrink-0"
        {...attributes}
        {...listeners}
      >
        <GripVertical size={16} />
      </button>

      <div className="w-12 h-12 rounded-lg bg-surface-subtle border border-line overflow-hidden shrink-0 relative">
        {game.thumbnailUrl ? (
          <Image
            src={game.thumbnailUrl}
            alt=""
            fill
            className="object-cover"
            sizes="48px"
          />
        ) : (
          <div className="w-full h-full bg-zinc-700" />
        )}
      </div>

      <div className="flex-1 min-w-0">
        <p className="font-medium text-sm text-content-1 truncate">
          {game.title}
        </p>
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
      </div>

      <button
        type="button"
        onClick={() => onToggleVisibility(game.id, !game.isVisible)}
        className="p-2 rounded-lg text-content-3 hover:text-content-1 hover:bg-surface-subtle transition-colors"
        title={game.isVisible ? "Hide from profile" : "Show on profile"}
      >
        {game.isVisible ? <Eye size={16} /> : <EyeOff size={16} />}
      </button>

      <button
        type="button"
        onClick={() => onDelete(game.id)}
        className="p-2 rounded-lg text-content-3 hover:text-red-500 hover:bg-surface-subtle transition-colors"
        title="Remove game"
      >
        <Trash2 size={16} />
      </button>
    </div>
  );
}

export function GamesManager({ initialGames }: GamesManagerProps) {
  const [games, setGames] = useState(initialGames);
  const [syncing, setSyncing] = useState(false);
  const [adding, setAdding] = useState(false);
  const [placeId, setPlaceId] = useState("");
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

  const handleAddGame = async () => {
    if (!placeId.trim()) return;
    setAdding(true);
    setError(null);
    try {
      const res = await fetch("/api/games", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ placeId: placeId.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(
          data.error === "ALREADY_EXISTS"
            ? "Game already in your portfolio"
            : "Could not add game — check the place ID"
        );
        return;
      }
      setPlaceId("");
      setMessage("Game added");
      await refreshGames();
    } catch {
      setError("Network error");
    } finally {
      setAdding(false);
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

  const handleDelete = async (id: string) => {
    if (!confirm("Remove this game from your portfolio?")) return;
    setGames((prev) => prev.filter((g) => g.id !== id));
    await fetch(`/api/games/${id}`, { method: "DELETE" });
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-content-1">
            My Games
          </h1>
          <p className="text-sm text-content-2 mt-1">
            {games.length} games · drag to reorder · toggle visibility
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
        <p className="text-sm text-accent bg-accent-subtle px-3 py-2 rounded-lg">
          {message}
        </p>
      )}
      {error && (
        <p className="text-sm text-red-500 bg-red-500/10 px-3 py-2 rounded-lg">
          {error}
        </p>
      )}

      <div className="surface-card rounded-xl p-4 flex flex-wrap gap-2">
        <input
          type="text"
          placeholder="Add game by place ID"
          value={placeId}
          onChange={(e) => setPlaceId(e.target.value)}
          className="flex-1 min-w-[200px] h-10 px-3 rounded-lg bg-surface-raised border border-line text-sm font-mono text-content-1"
        />
        <Button
          type="button"
          onClick={handleAddGame}
          disabled={adding || !placeId.trim()}
          className="gap-1.5"
        >
          <Plus size={14} />
          {adding ? "Adding..." : "Add game"}
        </Button>
      </div>

      {games.length === 0 ? (
        <div className="surface-card rounded-xl p-8 text-center">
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
                      onDelete={handleDelete}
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
                      onDelete={handleDelete}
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
