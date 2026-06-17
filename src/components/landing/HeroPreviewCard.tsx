import Link from "next/link";
import { RobloxImage } from "@/components/ui/RobloxImage";
import type { HeroGameData } from "@/lib/hero-game";
import { formatHeroVisits } from "@/lib/hero-game";
import { genrePillClass } from "@/lib/genre-colors";
import { cn } from "@/lib/utils";

interface HeroPreviewCardProps {
  game: HeroGameData;
}

export function HeroPreviewCard({ game }: HeroPreviewCardProps) {
  const likeWidth = game.likeRatio > 0 ? `${game.likeRatio}%` : "0%";

  return (
    <div className="relative w-full max-w-[380px] mx-auto lg:mx-0 lg:ml-auto h-[430px] overflow-visible">
      <div
        className="absolute top-8 left-4 right-4 rounded-xl overflow-hidden -rotate-[6deg] opacity-50 z-0
          bg-white border border-black/10 shadow-[0_4px_24px_rgba(0,0,0,0.08)]
          dark:bg-[#1c1c24] dark:border-white/10 dark:shadow-[0_4px_24px_rgba(0,0,0,0.25)]"
        aria-hidden
      >
        <div className="aspect-video bg-zinc-200 dark:bg-zinc-800 relative">
          {game.thumbnailUrl && (
            <RobloxImage
              src={game.thumbnailUrl}
              alt=""
              fill
              fallbackLetter={game.title[0] ?? "J"}
              className="object-cover opacity-40 blur-[1px]"
              sizes="380px"
            />
          )}
        </div>
        <div className="p-4 space-y-2">
          <div className="h-3.5 w-2/3 rounded bg-zinc-100 dark:bg-zinc-700" />
          <div className="h-2.5 w-1/3 rounded bg-zinc-50 dark:bg-zinc-800" />
        </div>
      </div>

      <div
        className="absolute inset-0 z-10 rounded-xl overflow-hidden -rotate-[3deg] transition-transform duration-300 hover:-rotate-[1deg]
          bg-white border border-black/10 shadow-[0_8px_32px_rgba(0,0,0,0.12)]
          dark:bg-[#1c1c24] dark:border-white/[0.15] dark:shadow-[0_8px_32px_rgba(0,0,0,0.3)]"
      >
        <div className="aspect-video bg-zinc-300 dark:bg-zinc-700 relative">
          <RobloxImage
            src={game.thumbnailUrl ?? ""}
            alt={game.title}
            fill
            fallbackLetter={game.title[0] ?? "J"}
            className="object-cover"
            sizes="380px"
            priority
          />
          <div className="absolute bottom-3.5 left-3.5 right-3.5">
            <div className="h-2 w-full rounded-full overflow-hidden bg-zinc-200/80 dark:bg-zinc-800/80">
              <div
                className="h-full rounded-full bg-[#34d399]"
                style={{ width: likeWidth }}
              />
            </div>
            <p className="text-[12px] mt-1.5 font-mono text-white drop-shadow-sm">
              {game.likeRatio > 0 ? `${game.likeRatio}% liked` : "No ratings yet"}
            </p>
          </div>
        </div>

        <div className="p-5">
          <h3 className="font-display font-semibold text-[18px] text-[#09090b] dark:text-white truncate">
            {game.title}
          </h3>
          {game.genre && (
            <span
              className={cn(
                "inline-block mt-1.5 text-[12px] px-2.5 py-0.5 rounded-full border",
                genrePillClass(game.genre)
              )}
            >
              {game.genre}
            </span>
          )}

          <div className="flex items-center gap-3 mt-3 text-[13px] font-mono text-zinc-600 dark:text-zinc-400">
            <span>{formatHeroVisits(game.visits)}</span>
            <span>·</span>
            <span>{game.playing.toLocaleString()} playing</span>
          </div>

          <div className="mt-4 pt-4 border-t border-black/10 dark:border-white/10 flex items-center justify-between">
            <span className="text-[12px] font-medium text-[#34d399]">
              Verified ✓
            </span>
            <Link
              href={game.playUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[13px] text-zinc-600 dark:text-zinc-400 hover:text-[#34d399] transition-colors"
            >
              Play →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
