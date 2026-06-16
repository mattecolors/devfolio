"use client";

import { useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { Eye, Lock, Star, Users } from "lucide-react";
import type { CardStyle, PortfolioGame } from "@/types";
import { cardStyleClass } from "@/lib/theme";
import { formatGameYear, formatNumber, getLikeRatio } from "@/lib/utils";
import { cn } from "@/lib/utils";

interface GameCardProps {
  game: PortfolioGame;
  cardStyle?: CardStyle;
}

export function GameCard({ game, cardStyle = "default" }: GameCardProps) {
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const likeRatio = getLikeRatio(game.likes, game.dislikes);
  const playUrl = `https://www.roblox.com/games/${game.placeId}`;
  const isVerified = game.verificationStatus === "verified";
  const showThumbnail = game.thumbnailUrl && !imgFailed && !game.isPrivate;
  const createdYear = formatGameYear(game.createdAt);

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.25 }}
      className={cn(
        "group rounded-xl overflow-hidden transition-shadow hover:shadow-lg",
        cardStyleClass(cardStyle)
      )}
    >
      <div className="relative aspect-video overflow-hidden bg-surface-subtle">
        {showThumbnail ? (
          <>
            {!imgLoaded && <div className="absolute inset-0 skeleton" />}
            <Image
              src={game.thumbnailUrl}
              alt={game.title}
              fill
              className={`object-cover transition-opacity duration-300 ${imgLoaded ? "opacity-100" : "opacity-0"}`}
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              onLoad={() => setImgLoaded(true)}
              onError={() => setImgFailed(true)}
            />
          </>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-surface-subtle">
            {game.isPrivate ? (
              <Lock size={28} className="text-amber-600/60" strokeWidth={1.5} />
            ) : (
              <div className="w-full h-full skeleton" />
            )}
          </div>
        )}

        {game.isPrivate && (
          <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-500/15 text-amber-600 border border-amber-500/25">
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
                <span className="text-[11px] text-content-3 bg-surface-subtle px-2 py-0.5 rounded-full">
                  {game.genre}
                </span>
              )}
              {game.isGroupGame && game.groupName && (
                <span className="text-[11px] text-content-3 bg-surface-subtle px-2 py-0.5 rounded-full truncate max-w-[140px]">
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
            <Eye size={12} strokeWidth={1.75} />
            {game.isPrivate ? "—" : formatNumber(game.visits)}
          </span>
          <span className="flex items-center gap-1">
            <Star size={12} strokeWidth={1.75} />
            {likeRatio > 0 ? `${likeRatio}%` : "—"}
          </span>
          <span className="flex items-center gap-1">
            <Users size={12} strokeWidth={1.75} />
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

        <div className="flex items-center justify-between pt-1">
          {isVerified ? (
            <span className="text-[11px] font-medium text-accent">Verified ✓</span>
          ) : (
            <span className="text-[11px] text-content-3/70">Unverified</span>
          )}
          {!game.isPrivate && (
            <a
              href={playUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[13px] text-content-2 hover:text-content-1 transition-colors duration-150"
            >
              Play →
            </a>
          )}
        </div>
      </div>
    </motion.article>
  );
}
