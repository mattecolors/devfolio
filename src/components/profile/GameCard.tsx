"use client";

import { useState } from "react";
import Image from "next/image";
import { motion, useMotionValue, useTransform, PanInfo } from "framer-motion";
import type { PortfolioGame } from "@/types";
import { cn, formatNumber, getLikeRatio } from "@/lib/utils";
import { TiltCard } from "@/components/ui/TiltCard";
import { Badge } from "@/components/ui/Badge";

interface GameCardProps {
  game: PortfolioGame;
  cardStyle?: "default" | "glass" | "outlined" | "elevated";
  index?: number;
  accentColor?: string;
}

const cardStyles = {
  default: "card-default",
  glass: "card-glass",
  outlined: "card-outlined",
  elevated: "card-elevated",
};

export function GameCard({
  game,
  cardStyle = "default",
  index = 0,
  accentColor = "#00d4aa",
}: GameCardProps) {
  const likeRatio = getLikeRatio(game.likes, game.dislikes);
  const playUrl = `https://www.roblox.com/games/${game.placeId}`;
  const [showStats, setShowStats] = useState(false);
  const dragX = useMotionValue(0);
  const statsOpacity = useTransform(dragX, [-80, 0], [1, 0]);

  const handleDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x < -40) {
      setShowStats(true);
    } else if (info.offset.x > 40) {
      setShowStats(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.08 }}
    >
      <TiltCard className="hidden sm:block">
        <CardContent
          game={game}
          cardStyle={cardStyle}
          accentColor={accentColor}
          likeRatio={likeRatio}
          playUrl={playUrl}
        />
      </TiltCard>

      {/* Mobile: swipe-to-reveal stats */}
      <div className="sm:hidden relative overflow-hidden rounded-xl">
        <motion.div
          drag="x"
          dragConstraints={{ left: -120, right: 0 }}
          dragElastic={0.1}
          onDragEnd={handleDragEnd}
          style={{ x: dragX }}
          className={cn("relative", cardStyles[cardStyle])}
        >
          <CardContent
            game={game}
            cardStyle={cardStyle}
            accentColor={accentColor}
            likeRatio={likeRatio}
            playUrl={playUrl}
            compact
          />
        </motion.div>

        <motion.div
          style={{ opacity: showStats ? 1 : statsOpacity }}
          className="absolute inset-y-0 right-0 w-28 flex flex-col items-center justify-center gap-3 bg-slate-850 border-l border-white/[0.06] pointer-events-none"
        >
          <MobileStat label="Visits" value={formatNumber(game.visits)} />
          <MobileStat
            label="Rating"
            value={likeRatio > 0 ? `${likeRatio}%` : "—"}
          />
          <MobileStat label="Live" value={formatNumber(game.concurrent)} />
          <span className="text-[9px] text-slate-600 uppercase tracking-wider">
            Swipe ←
          </span>
        </motion.div>
      </div>
    </motion.div>
  );
}

function CardContent({
  game,
  cardStyle,
  accentColor,
  likeRatio,
  playUrl,
  compact,
}: {
  game: PortfolioGame;
  cardStyle: GameCardProps["cardStyle"];
  accentColor: string;
  likeRatio: number;
  playUrl: string;
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        "group overflow-hidden transition-colors duration-300",
        !compact && cardStyles[cardStyle ?? "default"]
      )}
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-slate-850">
        {game.thumbnailUrl ? (
          <Image
            src={game.thumbnailUrl}
            alt={game.title}
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          />
        ) : (
          <div className="absolute inset-0 skeleton" />
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

        {game.concurrent > 0 && (
          <div className="absolute top-3 right-3 flex items-center gap-1.5 px-2.5 py-1 rounded-full glass text-xs font-mono">
            <span className="w-1.5 h-1.5 rounded-full bg-teal animate-pulse" />
            {formatNumber(game.concurrent)} playing
          </div>
        )}

        <div className="absolute top-3 left-3">
          <Badge
            variant={
              game.verificationStatus === "verified" ? "verified" : "claimed"
            }
          />
        </div>
      </div>

      <div className="p-4 space-y-3">
        <div>
          <h3 className="font-display font-semibold text-slate-100 truncate group-hover:text-teal transition-colors">
            {game.title}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">{game.genre}</p>
        </div>

        {!compact && (
          <div className="flex items-center gap-4 text-xs font-mono text-slate-400">
            <Stat label="Visits" value={formatNumber(game.visits)} />
            <Stat
              label="Rating"
              value={likeRatio > 0 ? `${likeRatio}%` : "—"}
            />
            <Stat label="Favorites" value={formatNumber(game.favorites)} />
          </div>
        )}

        <a
          href={playUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 w-full h-10 rounded-lg text-sm font-medium transition-all duration-200 tap-target"
          style={{
            backgroundColor: `${accentColor}15`,
            color: accentColor,
            border: `1px solid ${accentColor}30`,
          }}
        >
          Play on Roblox
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M7 17L17 7M17 7H7M17 7V17" />
          </svg>
        </a>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col">
      <span className="text-slate-100 font-medium">{value}</span>
      <span className="text-slate-600">{label}</span>
    </div>
  );
}

function MobileStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col items-center">
      <span className="text-slate-100 font-mono text-sm font-medium">
        {value}
      </span>
      <span className="text-slate-600 text-[10px]">{label}</span>
    </div>
  );
}
