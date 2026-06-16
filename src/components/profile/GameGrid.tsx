"use client";

import type { PortfolioGame, ProfileTheme } from "@/types";
import { GameCard } from "@/components/profile/GameCard";
import { GameCardSkeleton } from "@/components/ui/Skeleton";

interface GameGridProps {
  games: PortfolioGame[];
  theme: ProfileTheme;
  loading?: boolean;
}

export function GameGrid({ games, theme, loading }: GameGridProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {Array.from({ length: 6 }).map((_, i) => (
          <GameCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (games.length === 0) {
    return (
      <div className="card-default p-12 text-center">
        <p className="text-slate-400">No public games found for this developer.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
      {games.map((game, i) => (
        <GameCard
          key={game.universeId}
          game={game}
          cardStyle={theme.cardStyle}
          accentColor={theme.accentColor}
          index={i}
        />
      ))}
    </div>
  );
}
