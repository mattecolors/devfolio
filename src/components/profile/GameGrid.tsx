"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Gamepad2 } from "lucide-react";
import type { CardStyle, PortfolioGame } from "@/types";
import { GameCard } from "@/components/profile/GameCard";
import { GameCardSkeleton } from "@/components/ui/Skeleton";

interface GameGridProps {
  games: PortfolioGame[];
  loading?: boolean;
  includeGroupGames: boolean;
  cardStyle?: CardStyle;
}

export function GameGrid({
  games,
  loading,
  includeGroupGames,
  cardStyle = "default",
}: GameGridProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <GameCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (games.length === 0) {
    return (
      <div className="surface-card rounded-xl p-12 text-center">
        <Gamepad2
          size={32}
          className="mx-auto text-content-3 mb-4"
          strokeWidth={1.5}
        />
        <p className="text-content-1 font-medium mb-2">No public games found</p>
        <p className="text-sm text-content-3 max-w-sm mx-auto">
          {!includeGroupGames
            ? "Try enabling \"Include group games\" — you may have contributions through Roblox groups."
            : "This developer may not have any public games, or they may all be private."}
        </p>
      </div>
    );
  }

  return (
    <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <AnimatePresence mode="popLayout">
        {games.map((game) => (
          <GameCard key={game.universeId} game={game} cardStyle={cardStyle} />
        ))}
      </AnimatePresence>
    </motion.div>
  );
}
