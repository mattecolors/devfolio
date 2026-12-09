"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Gamepad2 } from "lucide-react";
import type { CardStyle, LayoutType, PortfolioGame } from "@/types";
import { GameCard } from "@/components/profile/GameCard";
import { GameCardSkeleton } from "@/components/ui/Skeleton";
import { layoutGridClass, layoutItemClass } from "@/lib/theme";
import { cn } from "@/lib/utils";

interface GameGridProps {
  games: PortfolioGame[];
  loading?: boolean;
  syncing?: boolean;
  skeletonCount?: number;
  newGameIds?: Set<string>;
  includeGroupGames: boolean;
  cardStyle?: CardStyle;
  layout?: LayoutType;
}

export function GameGrid({
  games,
  loading,
  syncing = false,
  skeletonCount = 0,
  newGameIds,
  includeGroupGames,
  cardStyle = "default",
  layout = "grid",
}: GameGridProps) {
  const gridClass = layoutGridClass(layout);

  if (loading && games.length === 0) {
    return (
      <div className={gridClass}>
        {Array.from({ length: 6 }).map((_, i) => (
          <GameCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (games.length === 0 && !syncing) {
    return (
      <div className="rounded-2xl border border-dashed border-line bg-surface-raised p-12 text-center">
        <Gamepad2
          size={36}
          className="mx-auto text-content-3 mb-4"
          strokeWidth={1.5}
        />
        <p className="text-content-1 font-medium mb-2">
          Nothing here yet
        </p>
        <p className="text-sm text-content-2 max-w-sm mx-auto leading-relaxed">
          {!includeGroupGames
            ? "Try enabling \"Include group games\" — this developer may have contributions through Roblox groups."
            : "Try adjusting your filters or check back later — this developer may not have public games right now."}
        </p>
      </div>
    );
  }

  const skeletons = syncing ? (skeletonCount > 0 ? skeletonCount : 4) : 0;

  return (
    <div className={gridClass}>
      <AnimatePresence initial={false} mode="popLayout">
        {games.map((game, index) => {
          const isNew = newGameIds?.has(game.universeId);
          return (
            <motion.div
              key={game.universeId}
              className={cn("h-full", layoutItemClass(layout, index))}
              layout
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{
                duration: 0.55,
                delay: isNew ? (index % 8) * 0.05 : Math.min(index, 10) * 0.035,
                ease: [0.16, 1, 0.3, 1],
                layout: { type: "spring", stiffness: 380, damping: 36 },
              }}
            >
              <GameCard game={game} cardStyle={cardStyle} layout={layout} />
            </motion.div>
          );
        })}
        {syncing &&
          Array.from({ length: skeletons }).map((_, i) => (
            <div key={`skel-${i}`} className="h-full">
              <GameCardSkeleton />
            </div>
          ))}
      </AnimatePresence>
    </div>
  );
}
