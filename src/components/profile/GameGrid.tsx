"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Gamepad2, Search } from "lucide-react";
import type { CardStyle, PortfolioGame } from "@/types";
import { GameCard } from "@/components/profile/GameCard";
import { GameCardSkeleton } from "@/components/ui/Skeleton";

interface GameGridProps {
  games: PortfolioGame[];
  loading?: boolean;
  syncing?: boolean;
  skeletonCount?: number;
  newGameIds?: Set<string>;
  includeGroupGames: boolean;
  cardStyle?: CardStyle;
}

export function GameGrid({
  games,
  loading,
  syncing = false,
  skeletonCount = 0,
  newGameIds,
  includeGroupGames,
  cardStyle = "default",
}: GameGridProps) {
  if (loading && games.length === 0) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <GameCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (games.length === 0 && !syncing) {
    return (
      <div className="surface-card rounded-xl p-12 text-center">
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
            ? "Try enabling \"Include group games\" — you may have contributions through Roblox groups."
            : "Try adjusting your filters or check back later — this developer may not have public games right now."}
        </p>
        <Search
          size={20}
          className="mx-auto mt-4 text-content-3/40"
          strokeWidth={1.5}
        />
      </div>
    );
  }

  const skeletons = syncing ? (skeletonCount > 0 ? skeletonCount : 4) : 0;

  return (
    <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <AnimatePresence mode="popLayout">
        {games.map((game, index) => {
          const isNew = newGameIds?.has(game.universeId);
          return (
            <motion.div
              key={game.universeId}
              layout
              initial={isNew ? { opacity: 0, y: 16 } : false}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{
                duration: 0.35,
                delay: isNew ? (index % 8) * 0.05 : 0,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              <GameCard game={game} cardStyle={cardStyle} />
            </motion.div>
          );
        })}
        {syncing &&
          Array.from({ length: skeletons }).map((_, i) => (
            <motion.div
              key={`skel-${i}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <GameCardSkeleton />
            </motion.div>
          ))}
      </AnimatePresence>
    </motion.div>
  );
}
