"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { HeroPreviewCard } from "@/components/landing/HeroPreviewCard";
import type { HeroGameData } from "@/lib/hero-game";
import { profilePath } from "@/lib/profile-path";
import { cn } from "@/lib/utils";

interface HeroSectionProps {
  heroGame: HeroGameData;
}

const USERNAME_RE = /^[a-zA-Z0-9_]{3,20}$/;

export function HeroSection({ heroGame }: HeroSectionProps) {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [shake, setShake] = useState(false);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = value.trim().replace(/^@/, "");
    if (!USERNAME_RE.test(trimmed)) {
      setShake(true);
      setTimeout(() => setShake(false), 450);
      return;
    }
    router.push(profilePath(trimmed));
  };

  return (
    <section className="relative overflow-hidden -mt-14 pt-14">
      {/* backdrop, faded out at the bottom so nothing ends in a hard edge */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ maskImage: "linear-gradient(to bottom, black 55%, transparent 100%)", WebkitMaskImage: "linear-gradient(to bottom, black 55%, transparent 100%)" }}
        aria-hidden
      >
      <div className="absolute inset-0 blueprint" />
      <div
        className="absolute left-1/2 top-[-30%] w-[1100px] h-[900px] -translate-x-1/2 rounded-full pointer-events-none opacity-70 dark:opacity-100"
        style={{ background: "radial-gradient(closest-side, var(--glow), transparent)" }}
        aria-hidden
      />
      <div
        className="absolute left-1/2 top-[38%] w-[1400px] h-[1400px] -translate-x-1/2 pointer-events-none opacity-[0.35] dark:opacity-60 df-motion-off"
        style={{
          background: "conic-gradient(from 0deg, transparent 0deg, var(--accent-subtle) 40deg, transparent 90deg)",
          animation: "df-sweep 24s linear infinite",
          maskImage: "radial-gradient(closest-side, black 40%, transparent 70%)",
        }}
      />
      </div>

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-14 sm:pt-20 pb-6 text-center">
        <Link
          href="/explore"
          className="df-rise inline-flex items-center gap-2 h-8 pl-1 pr-3 rounded-full glass border border-line text-[12.5px] text-content-2 hover:text-content-1 transition-colors"
          style={{ ["--d" as string]: 0 }}
        >
          <span className="h-6 px-2.5 inline-flex items-center rounded-full bg-accent text-accent-text text-[11px] font-semibold">
            New
          </span>
          Verified group contributions
          <ArrowRight size={13} />
        </Link>

        <h1
          className="df-rise mt-6 font-display font-semibold text-content-1 tracking-[-0.045em] leading-[0.98] text-[clamp(2.6rem,7.4vw,5.6rem)] text-balance"
          style={{ ["--d" as string]: 80 }}
        >
          Your games deserve
          <br />
          <span className="text-gradient-accent">a real portfolio.</span>
        </h1>

        <p
          className="df-rise mt-5 text-base sm:text-lg text-content-2 leading-relaxed max-w-xl mx-auto text-balance"
          style={{ ["--d" as string]: 160 }}
        >
          Live stats, verified contributions and one link to share. Built for Roblox developers, by Roblox developers.
        </p>

        <div id="get-started" className="df-rise mt-8 scroll-mt-28" style={{ ["--d" as string]: 240 }}>
          <form
            onSubmit={handleSubmit}
            className={cn(
              "group mx-auto flex items-center max-w-[480px] h-14 pl-4 pr-1.5 rounded-full glass border border-line",
              "shadow-[0_20px_60px_-28px_var(--glow)] focus-within:border-accent transition-colors",
              shake && "animate-[df-shake_0.45s_ease]"
            )}
          >
            <span className="font-mono text-[13px] text-content-3 whitespace-nowrap hidden min-[420px]:inline">
              devfolio.lol/users/
            </span>
            <input
              data-bare
              name="username"
              type="text"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="yourname"
              autoComplete="off"
              spellCheck={false}
              aria-label="Roblox username"
              className="flex-1 min-w-0 h-full bg-transparent border-0 shadow-none appearance-none font-mono text-[14px] text-content-1 placeholder:text-content-3 focus:outline-none focus:ring-0 px-0"
            />
            <button
              type="submit"
              className="h-11 px-5 rounded-full bg-accent text-accent-text text-sm font-medium inline-flex items-center gap-1.5 hover:bg-accent-hover active:scale-[0.97] transition-all"
            >
              Preview <ArrowRight size={15} />
            </button>
          </form>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[14px]">
            <Link href="/claim" className="text-content-1 font-medium hover:text-accent transition-colors">
              Claim your page →
            </Link>
            <span className="text-content-3 hidden sm:inline">·</span>
            <Link href="/preview/Defaultio" className="text-content-2 hover:text-content-1 transition-colors">
              See an example
            </Link>
          </div>
        </div>

        <div className="df-rise mt-14 sm:mt-16" style={{ ["--d" as string]: 380 }}>
          <HeroPreviewCard game={heroGame} />
        </div>
      </div>

      <style>{`
        @keyframes df-shake { 20%, 60% { transform: translateX(-6px); } 40%, 80% { transform: translateX(6px); } }
      `}</style>
    </section>
  );
}
