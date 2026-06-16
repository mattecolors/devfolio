"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Eye, Lock, Star, Users } from "lucide-react";
import type { CardStyle, PortfolioGame } from "@/types";
import { cardStyleClass } from "@/lib/theme";
import { genrePillClass } from "@/lib/genre-colors";
import { RobloxImage } from "@/components/ui/RobloxImage";
import { formatGameYear, formatNumber, getLikeRatio } from "@/lib/utils";
import { cn } from "@/lib/utils";

interface GameCardProps {
  game: PortfolioGame;
  cardStyle?: CardStyle;
}

function verificationLabel(game: PortfolioGame): {
  text: string;
  className: string;
} {
  if (game.verificationStatus === "verified") {
    return { text: "Verified ✓", className: "text-accent font-medium" };
  }
  if (
    game.verificationStatus === "role_mismatch" ||
    game.verificationStatus === "suspicious"
  ) {
    return {
      text: game.verificationNote ?? "Unverified (role mismatch)",
      className: "text-warm text-[10px]",
    };
  }
  return { text: "Unverified", className: "text-content-3/70" };
}

export function GameCard({ game, cardStyle = "default" }: GameCardProps) {
  const likeRatio = getLikeRatio(game.likes, game.dislikes);
  const playUrl = `https://www.roblox.com/games/${game.placeId}`;
  const showThumbnail = game.thumbnailUrl && !game.isPrivate;
  const createdYear = formatGameYear(game.createdAt);
  const badge = verificationLabel(game);

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ type: "spring", stiffness: 380, damping: 28 }}
      whileHover={{ y: -4 }}
      className={cn(
        "group rounded-xl overflow-hidden transition-shadow hover:shadow-lg hover:shadow-accent/5",
        cardStyleClass(cardStyle)
      )}
    >
      <div className="relative aspect-video overflow-hidden bg-surface-subtle">
        {showThumbnail ? (
          <RobloxImage
            src={game.thumbnailUrl}
            alt={game.title}
            fill
            fallbackLetter={game.title[0] ?? "?"}
            className="object-cover"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-surface-subtle">
            {game.isPrivate ? (
              <Lock size={28} className="text-warm/60" strokeWidth={1.5} />
            ) : (
              <div className="w-full h-full flex items-center justify-center font-display font-bold text-3xl text-content-3 bg-surface-subtle">
                {(game.title[0] ?? "?").toUpperCase()}
              </div>
            )}
          </div>
        )}

        {game.isPrivate && (
          <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-medium bg-warm/15 text-warm border border-warm/25">
            Private
          </span>
        )}
      </div>

      <div className="p-4">
        <div className="flex items-start justify-between gap-2 mb-2">
          <div className="min-w-0 flex-1">
            <h3 className="font-display font-semibold text-[15px] text-content-1 truncate">
              {game.title}
            </h3>
            <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
              {game.genre && (
                <span
                  className={cn(
                    "text-[11px] px-2 py-0.5 rounded-full border",
                    genrePillClass(game.genre)
                  )}
                >
                  {game.genre}
                </span>
              )}
              {game.isGroupGame && game.groupName && (
                <span className="text-[11px] text-info bg-info/10 px-2 py-0.5 rounded-full border border-info/20 truncate max-w-[140px]">
                  {game.groupName}
                </span>
              )}
            </div>
            {createdYear && (
              <p className="text-[10px] text-content-3 mt-1">{createdYear}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-4 text-[12px] font-mono text-content-2 mb-3">
          <span className="flex items-center gap-1">
            <Eye size={12} strokeWidth={1.75} className="text-accent" />
            {game.isPrivate ? "—" : formatNumber(game.visits)}
          </span>
          <span className="flex items-center gap-1">
            <Star size={12} strokeWidth={1.75} className="text-warm" />
            {likeRatio > 0 ? `${likeRatio}%` : "—"}
          </span>
          <span className="flex items-center gap-1">
            <Users size={12} strokeWidth={1.75} className="text-info" />
            {game.concurrent > 0 ? (
              formatNumber(game.concurrent)
            ) : (
              <span className="text-content-3">Offline</span>
            )}
          </span>
        </div>

        {likeRatio > 0 && (
          <div className="h-1 w-full bg-surface-subtle rounded-full overflow-hidden mb-3">
            <div
              className="h-full bg-accent rounded-full"
              style={{ width: `${likeRatio}%` }}
            />
          </div>
        )}

        <div className="flex items-center justify-between pt-1 gap-2">
          <span className={cn("text-[11px]", badge.className)}>
            {badge.text}
          </span>
          {!game.isPrivate && (
            <a
              href={playUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[13px] text-info hover:text-content-1 transition-colors duration-150 shrink-0"
            >
              Play →
            </a>
          )}
        </div>
      </div>
    </motion.article>
  );
}
