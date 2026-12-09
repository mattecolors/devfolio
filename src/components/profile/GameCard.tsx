"use client";

import { BadgeCheck, Eye, Lock, Play, Star, Users } from "lucide-react";
import type { CardStyle, LayoutType, PortfolioGame } from "@/types";
import { cardStyleClass } from "@/lib/theme";
import { genrePillClass } from "@/lib/genre-colors";
import { RobloxImage } from "@/components/ui/RobloxImage";
import { formatGameYear, formatNumber, getLikeRatio } from "@/lib/utils";
import { cn } from "@/lib/utils";

interface GameCardProps {
  game: PortfolioGame;
  cardStyle?: CardStyle;
  layout?: LayoutType;
}

function verificationLabel(game: PortfolioGame): {
  text: string;
  className: string;
} {
  if (game.verificationStatus === "verified") {
    return { text: "Verified", className: "text-accent font-medium" };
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
  return { text: "Unverified", className: "text-content-3" };
}

function GameThumbnail({
  game,
  className,
  sizes,
  letterClassName,
  playUrl,
  linkOnDesktop = false,
}: {
  game: PortfolioGame;
  className?: string;
  sizes: string;
  letterClassName?: string;
  playUrl?: string;
  linkOnDesktop?: boolean;
}) {
  const showThumbnail = game.thumbnailUrl && !game.isPrivate;
  const canLink = linkOnDesktop && playUrl && !game.isPrivate;

  const inner = (
    <>
      {showThumbnail ? (
        <RobloxImage
          src={game.thumbnailUrl}
          alt={game.title}
          fill
          fallbackLetter={game.title[0] ?? "?"}
          className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.06]"
          sizes={sizes}
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center bg-surface-subtle">
          {game.isPrivate ? (
            <Lock size={28} className="text-content-3" strokeWidth={1.5} />
          ) : (
            <div
              className={cn(
                "w-full h-full flex items-center justify-center font-display font-bold text-content-3 bg-surface-subtle",
                letterClassName
              )}
            >
              {(game.title[0] ?? "?").toUpperCase()}
            </div>
          )}
        </div>
      )}

      {game.isPrivate && (
        <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-[10.5px] font-medium bg-black/60 text-white backdrop-blur">
          Private
        </span>
      )}
    </>
  );

  const shellClass = cn(
    "relative overflow-hidden bg-surface-subtle",
    canLink &&
      "pointer-events-none lg:pointer-events-auto lg:cursor-pointer",
    className
  );

  if (canLink) {
    return (
      <a
        href={playUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={shellClass}
        aria-label={`Play ${game.title}`}
      >
        {inner}
      </a>
    );
  }

  return <div className={shellClass}>{inner}</div>;
}

export function GameCard({
  game,
  cardStyle = "default",
  layout = "grid",
}: GameCardProps) {
  const likeRatio = getLikeRatio(game.likes, game.dislikes);
  const playUrl = `https://www.roblox.com/games/${game.placeId}`;
  const createdYear = formatGameYear(game.createdAt);
  const badge = verificationLabel(game);
  const shell = cn(
    "group overflow-hidden transition-[transform,box-shadow,border-color] duration-500 ease-[cubic-bezier(0.34,1.4,0.64,1)] hover:-translate-y-1 hover:shadow-[0_24px_50px_-24px_var(--glow)] hover:border-[color-mix(in_srgb,var(--accent)_45%,var(--border))]",
    cardStyleClass(cardStyle)
  );

  if (layout === "minimal") {
    return (
      <article className={cn(shell, "flex items-center gap-3 rounded-2xl p-3")}>
        <GameThumbnail
          game={game}
          className="w-14 h-14 shrink-0 rounded-xl"
          sizes="56px"
          letterClassName="text-lg"
          playUrl={playUrl}
          linkOnDesktop
        />
        <div className="min-w-0 flex-1">
          <h3 className="font-display font-semibold text-sm text-content-1 truncate">
            {game.title}
          </h3>
          <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] font-mono text-content-2">
            <span className="flex items-center gap-1">
              <Eye size={11} strokeWidth={1.75} className="text-content-3" />
              {game.isPrivate ? "—" : formatNumber(game.visits)}
            </span>
            <span className="flex items-center gap-1">
              <Star size={11} strokeWidth={1.75} className="text-content-3" />
              {likeRatio > 0 ? `${likeRatio}%` : "—"}
            </span>
            <span className={cn("text-[10px]", badge.className)}>{badge.text}</span>
          </div>
        </div>
        {!game.isPrivate && (
          <a
            href={playUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 h-7 px-3 rounded-full bg-accent-subtle text-accent text-xs font-medium hover:bg-accent hover:text-accent-text transition-colors shrink-0"
          >
            <Play size={12} className="fill-current" /> Play
          </a>
        )}
      </article>
    );
  }

  if (layout === "magazine") {
    return (
      <article className={cn(shell, "flex flex-col sm:flex-row rounded-2xl")}>
        <GameThumbnail
          game={game}
          className="aspect-video sm:aspect-auto sm:w-44 md:w-52 shrink-0"
          sizes="(max-width: 640px) 100vw, 208px"
          playUrl={playUrl}
          linkOnDesktop
        />
        <div className="p-4 flex flex-col flex-1 min-w-0">
          <h3 className="font-display font-semibold text-lg text-content-1 truncate">
            {game.title}
          </h3>
          <div className="flex flex-wrap items-center gap-1.5 mt-2">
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
              <span className="text-[11px] text-accent bg-accent-subtle px-2 py-0.5 rounded-full truncate max-w-[160px]">
                {game.groupName}
              </span>
            )}
            {createdYear && (
              <span className="text-[10px] text-content-3">{createdYear}</span>
            )}
          </div>
          <div className="flex items-center gap-4 text-[12px] font-mono text-content-2 mt-3 mb-3">
            <span className="flex items-center gap-1">
              <Eye size={12} strokeWidth={1.75} className="text-content-3" />
              {game.isPrivate ? "—" : formatNumber(game.visits)}
            </span>
            <span className="flex items-center gap-1">
              <Star size={12} strokeWidth={1.75} className="text-content-3" />
              {likeRatio > 0 ? `${likeRatio}%` : "—"}
            </span>
            <span className="flex items-center gap-1">
              <Users size={12} strokeWidth={1.75} className="text-content-3" />
              {game.concurrent > 0 ? (
                formatNumber(game.concurrent)
              ) : (
                <span className="text-content-3">Offline</span>
              )}
            </span>
          </div>
          <div className="flex items-center justify-between pt-1 gap-2 mt-auto">
            <span className={cn("inline-flex items-center gap-1 text-[11.5px]", badge.className)}>
              {game.verificationStatus === "verified" && <BadgeCheck size={13} />}
              {badge.text}
            </span>
            {!game.isPrivate && (
              <a
                href={playUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full bg-accent-subtle text-accent text-[12.5px] font-medium hover:bg-accent hover:text-accent-text transition-colors duration-300 shrink-0"
              >
                <Play size={12} className="fill-current" /> Play
              </a>
            )}
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className={cn(shell, "h-full flex flex-col rounded-2xl")}>
      <GameThumbnail
        game={game}
        className="aspect-video"
        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
        letterClassName="text-3xl"
        playUrl={playUrl}
        linkOnDesktop
      />

      <div className="p-5 flex flex-col flex-1">
        <div className="flex items-start justify-between gap-2 mb-2">
          <div className="min-w-0 flex-1">
            <h3 className="font-display font-semibold text-[16px] tracking-[-0.01em] text-content-1 truncate">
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
                <span className="text-[11px] text-accent bg-accent-subtle px-2 py-0.5 rounded-full truncate max-w-[160px]">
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
            <Eye size={12} strokeWidth={1.75} className="text-content-3" />
            {game.isPrivate ? "—" : formatNumber(game.visits)}
          </span>
          <span className="flex items-center gap-1">
            <Star size={12} strokeWidth={1.75} className="text-content-3" />
            {likeRatio > 0 ? `${likeRatio}%` : "—"}
          </span>
          <span className="flex items-center gap-1">
            <Users size={12} strokeWidth={1.75} className="text-content-3" />
            {game.concurrent > 0 ? (
              formatNumber(game.concurrent)
            ) : (
              <span className="text-content-3">Offline</span>
            )}
          </span>
        </div>

        <div className="h-1 w-full bg-surface-subtle rounded-full overflow-hidden mb-4 shrink-0">
          {likeRatio > 0 && (
            <div
              className="h-full rounded-full bg-gradient-to-r from-accent to-[color-mix(in_srgb,var(--accent)_55%,white)] origin-left animate-[df-grow_1.2s_cubic-bezier(0.16,1,0.3,1)_both]"
              style={{ width: `${likeRatio}%` }}
            />
          )}
        </div>

        <div className="flex items-center justify-between pt-1 gap-2 mt-auto">
          <span className={cn("inline-flex items-center gap-1 text-[11.5px]", badge.className)}>
            {game.verificationStatus === "verified" && <BadgeCheck size={13} />}
            {badge.text}
          </span>
          {!game.isPrivate && (
            <a
              href={playUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full bg-accent-subtle text-accent text-[12.5px] font-medium hover:bg-accent hover:text-accent-text transition-colors duration-300 shrink-0"
            >
              <Play size={12} className="fill-current" /> Play
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
