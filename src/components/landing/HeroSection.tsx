"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/Button";
import { HeroPreviewCard } from "@/components/landing/HeroPreviewCard";
import { BackgroundDecor } from "@/components/ui/BackgroundDecor";
import type { HeroGameData } from "@/lib/hero-game";
import { profilePath } from "@/lib/profile-path";

interface HeroSectionProps {
  heroGame: HeroGameData;
}

export function HeroSection({ heroGame }: HeroSectionProps) {
  const router = useRouter();

  const goToProfile = (username: string) => {
    router.push(profilePath(username));
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const input = form.elements.namedItem("username") as HTMLInputElement;
    const trimmed = input?.value.trim() ?? "";

    if (!trimmed) {
      return;
    }
    if (!/^[a-zA-Z0-9_]{3,20}$/.test(trimmed)) {
      return;
    }
    goToProfile(trimmed);
  };

  return (
    <section className="relative min-h-[85vh] flex items-center noise-texture border-b border-line overflow-visible">
      <div className="absolute inset-0 dot-grid pointer-events-none" />
      <BackgroundDecor />

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 w-full py-10 sm:py-12">
        <div className="grid lg:grid-cols-2 gap-10 lg:gap-14 items-center">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="mx-auto lg:mx-0 w-full max-w-lg lg:max-w-none"
          >
            <p className="text-[11px] text-content-3 tracking-[0.2em] uppercase mb-4 text-center lg:text-left">
              Portfolio platform for Roblox developers
            </p>

            <h1 className="font-display font-bold text-hero text-content-1 text-center lg:text-left">
              Your games deserve
              <br />
              a real portfolio.
            </h1>

            <p className="mt-4 text-base sm:text-lg text-content-2 leading-[1.7] max-w-md mx-auto lg:mx-0 text-center lg:text-left">
              Showcase your games with live stats, verified contributions,
              and a shareable profile page. Built for devs, by devs.
            </p>

            <div
              id="get-started"
              className="mt-8 max-w-sm mx-auto lg:mx-0 scroll-mt-24"
            >
              <form onSubmit={handleSubmit} className="space-y-2">
                <div className="flex gap-2">
                  <input
                    name="username"
                    type="text"
                    placeholder="@username"
                    className="flex-1 h-11 px-3 rounded-lg bg-surface-raised border border-line text-sm text-content-1 placeholder:text-content-3 focus:outline-none focus:border-content-3 transition-colors font-mono"
                  />
                  <Button type="submit" size="md">
                    Go
                  </Button>
                </div>
                <p className="text-xs text-content-3">
                  Enter your Roblox username — claimed pages open at devfolio.lol/users/you
                </p>
              </form>

              <div className="mt-4 flex flex-wrap items-center justify-center lg:justify-start gap-4">
                <Link href="/claim">
                  <Button type="button" size="lg">
                    Claim your page
                  </Button>
                </Link>
                <Link
                  href="/preview/Defaultio"
                  className="text-[15px] text-content-2 hover:text-content-1 transition-colors duration-150"
                >
                  See an example →
                </Link>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="hidden sm:flex justify-center lg:justify-end overflow-visible"
          >
            <HeroPreviewCard game={heroGame} />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
