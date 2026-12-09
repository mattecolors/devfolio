"use client";

import Link from "next/link";
import { useRef } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { BadgeCheck, Copy, Users } from "lucide-react";
import { RobloxImage } from "@/components/ui/RobloxImage";
import type { HeroGameData } from "@/lib/hero-game";
import { formatHeroVisits } from "@/lib/hero-game";
import { genrePillClass } from "@/lib/genre-colors";
import { cn } from "@/lib/utils";

interface HeroPreviewCardProps {
  game: HeroGameData;
}

const SPARK = [12, 18, 15, 22, 28, 24, 33, 38, 35, 46, 52, 49, 61, 70];

function Sparkline() {
  const max = Math.max(...SPARK);
  const pts = SPARK.map((v, i) => `${(i / (SPARK.length - 1)) * 100},${40 - (v / max) * 36}`).join(" ");
  return (
    <svg viewBox="0 0 100 42" className="w-full h-16" preserveAspectRatio="none" aria-hidden>
      <defs>
        <linearGradient id="df-spark" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--accent)" stopOpacity="0.35" />
          <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={`0,42 ${pts} 100,42`} fill="url(#df-spark)" />
      <polyline
        points={pts}
        fill="none"
        stroke="var(--accent)"
        strokeWidth="1.6"
        vectorEffect="non-scaling-stroke"
        strokeLinejoin="round"
        strokeDasharray="220"
        strokeDashoffset="220"
        style={{ animation: "df-draw 1.8s var(--ease-out) 0.9s forwards" }}
      />
    </svg>
  );
}

/** Generic blocky avatar for the mock profile card. */
function MockAvatar() {
  return (
    <svg viewBox="0 0 44 44" className="w-11 h-11 shrink-0 rounded-full ring-2 ring-surface-raised" aria-hidden>
      <defs>
        <linearGradient id="df-av" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7c9bff" />
          <stop offset="1" stopColor="#335fff" />
        </linearGradient>
      </defs>
      <rect width="44" height="44" fill="url(#df-av)" />
      <rect x="11" y="31" width="22" height="16" rx="5" fill="#1b2a6b" />
      <rect x="13" y="10" width="18" height="18" rx="5" fill="#ffd9b8" />
      <rect x="12" y="8" width="20" height="6" rx="3" fill="#2a1f1a" />
      <rect x="17.2" y="17.5" width="2.4" height="3.6" rx="1.2" fill="#1d1d1f" />
      <rect x="24.4" y="17.5" width="2.4" height="3.6" rx="1.2" fill="#1d1d1f" />
      <path d="M18.5 23.6c1.9 1.6 5.1 1.6 7 0" stroke="#1d1d1f" strokeWidth="1.4" fill="none" strokeLinecap="round" />
    </svg>
  );
}

const cardBase =
  "rounded-2xl border border-line bg-surface-raised shadow-[0_30px_80px_-30px_rgba(0,0,0,0.45)] text-left";

export function HeroPreviewCard({ game }: HeroPreviewCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 120, damping: 18 });
  const sy = useSpring(my, { stiffness: 120, damping: 18 });
  const rotY = useTransform(sx, [-1, 1], [-7, 7]);
  const rotX = useTransform(sy, [-1, 1], [6, -6]);
  const sideShift = useTransform(sx, [-1, 1], [-14, 14]);
  const sideShiftNeg = useTransform(sideShift, (v) => -v);

  const onMove = (e: React.PointerEvent) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    mx.set(((e.clientX - r.left) / r.width) * 2 - 1);
    my.set(((e.clientY - r.top) / r.height) * 2 - 1);
  };
  const onLeave = () => {
    mx.set(0);
    my.set(0);
  };

  const likeWidth = game.likeRatio > 0 ? `${game.likeRatio}%` : "0%";

  return (
    <div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className="relative mx-auto w-full max-w-[920px] h-[400px] sm:h-[440px] [perspective:1400px]"
    >
      {/* left: profile card */}
      <motion.div
        style={{ x: sideShiftNeg }}
        className="absolute left-0 top-12 w-[260px] hidden md:block"
      >
        <div className={cn(cardBase, "p-5 -rotate-[7deg] opacity-95")}>
          <div className="flex items-center gap-3 min-w-0">
            <MockAvatar />
            <div className="min-w-0">
              <div className="flex items-center gap-1 text-[14px] font-semibold text-content-1">
                yourname <BadgeCheck size={14} className="text-accent" />
              </div>
              <div className="text-[11.5px] text-content-3 font-mono truncate">devfolio.lol/users/yourname</div>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 mt-5">
            {[
              ["12", "games"],
              ["2.1B", "visits"],
              ["48K", "peak"],
            ].map(([v, l]) => (
              <div key={l} className="rounded-xl bg-surface-subtle px-2.5 py-2">
                <div className="font-mono text-[14px] font-semibold text-content-1">{v}</div>
                <div className="text-[11px] text-content-3">{l}</div>
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-center justify-between gap-2 min-w-0 rounded-xl border border-line px-3 h-9 text-[12px] text-content-2">
            <span className="font-mono truncate min-w-0">devfolio.lol/users/yourname</span>
            <Copy size={13} className="text-content-3" />
          </div>
        </div>
      </motion.div>

      {/* right: stats card */}
      <motion.div style={{ x: sideShift }} className="absolute right-0 top-16 w-[250px] hidden md:block">
        <div className={cn(cardBase, "p-5 rotate-[6deg] opacity-95")}>
          <div className="flex items-center justify-between">
            <span className="text-[12px] text-content-3">Profile views</span>
            <span className="text-[11px] font-medium text-verified bg-verified-subtle rounded-full px-2 py-0.5">+38%</span>
          </div>
          <div className="mt-1 font-mono text-2xl font-semibold text-content-1 tracking-tight">14,902</div>
          <div className="mt-3 -mx-1">
            <Sparkline />
          </div>
          <div className="mt-3 flex items-center gap-2 text-[12px] text-content-2">
            <Users size={13} className="text-content-3" /> Group contributions verified
          </div>
        </div>
      </motion.div>

      {/* center: live game card */}
      <div className="absolute inset-x-0 top-0 flex justify-center px-2">
      <motion.div
        style={{ rotateX: rotX, rotateY: rotY, transformStyle: "preserve-3d" }}
        className="w-full max-w-[360px]"
      >
        <div className={cn(cardBase, "overflow-hidden ring-1 ring-[color-mix(in_srgb,var(--accent)_25%,transparent)] shadow-[0_40px_120px_-40px_var(--glow)]")}>
          <div className="aspect-video bg-surface-subtle relative">
            <RobloxImage
              src={game.thumbnailUrl ?? ""}
              alt={game.title}
              fill
              fallbackLetter={game.title[0] ?? "J"}
              className="object-cover"
              sizes="360px"
              priority
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
            <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full bg-black/55 backdrop-blur text-[11px] font-medium text-white">
              <span className="w-1.5 h-1.5 rounded-sm bg-white/90 rotate-45" />
              {game.playing.toLocaleString()} playing
            </span>
            <div className="absolute bottom-3.5 left-3.5 right-3.5">
              <div className="h-1.5 w-full rounded-full overflow-hidden bg-white/20">
                <motion.div
                  className="h-full rounded-full bg-accent"
                  initial={{ width: 0 }}
                  animate={{ width: likeWidth }}
                  transition={{ duration: 1.4, delay: 0.8, ease: [0.16, 1, 0.3, 1] }}
                />
              </div>
              <p className="text-[12px] mt-1.5 font-mono text-white/90">
                {game.likeRatio > 0 ? `${game.likeRatio}% liked` : "No ratings yet"}
              </p>
            </div>
          </div>

          <div className="p-5">
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-display font-semibold text-[19px] text-content-1 truncate tracking-tight">
                {game.title}
              </h3>
              {game.genre && (
                <span className={cn("shrink-0 text-[11.5px] px-2.5 py-0.5 rounded-full border", genrePillClass(game.genre))}>
                  {game.genre}
                </span>
              )}
            </div>
            <div className="mt-2 font-mono text-[13px] text-content-2">{formatHeroVisits(game.visits)}</div>
            <div className="mt-4 pt-4 border-t border-line flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-accent">
                <BadgeCheck size={15} /> Verified creator
              </span>
              <Link
                href={game.playUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[13px] text-content-2 hover:text-accent transition-colors"
              >
                Play →
              </Link>
            </div>
          </div>
        </div>
      </motion.div>
      </div>

      {/* floating chips */}
      <div
        className="absolute left-[18%] bottom-10 hidden lg:flex items-center gap-2 h-9 px-3.5 rounded-full glass border border-line text-[12.5px] text-content-1 shadow-lg"
        style={{ animation: "df-bob 6s ease-in-out infinite" }}
      >
        <span className="font-mono font-semibold">Live</span>
        <span className="text-content-3">Roblox stats</span>
      </div>
      <div
        className="absolute right-[17%] bottom-4 hidden lg:flex items-center gap-2 h-9 px-3.5 rounded-full glass border border-line text-[12.5px] text-content-1 shadow-lg"
        style={{ animation: "df-bob 7s ease-in-out 1.2s infinite" }}
      >
        <BadgeCheck size={14} className="text-accent" /> Roblox OAuth
      </div>

      {/* fade into page */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-surface to-transparent" />
    </div>
  );
}
