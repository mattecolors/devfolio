"use client";

import { motion } from "framer-motion";
import type { PortfolioProfile } from "@/types";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { RobloxImage } from "@/components/ui/RobloxImage";
import { formatNumber, formatRelativeTime } from "@/lib/utils";

interface ProfileHeroProps {
  profile: PortfolioProfile;
}

export function ProfileHero({ profile }: ProfileHeroProps) {
  const accent = profile.theme.accentColor;

  return (
    <section className="relative py-12 sm:py-16">
      <div className="flex flex-col items-center text-center">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}
          className="relative mb-6"
        >
          <div
            className="absolute -inset-1 rounded-full animate-pulse-glow"
            style={{
              background: `conic-gradient(from 0deg, ${accent}, transparent, ${accent})`,
              opacity: 0.4,
            }}
          />
          <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden border-2 border-slate-800 bg-slate-850">
            {profile.avatarUrl ? (
              <RobloxImage
                src={profile.avatarUrl}
                alt={profile.displayName}
                fill
                fallbackLetter={profile.displayName[0] ?? "?"}
                className="object-cover"
                priority
                sizes="112px"
              />
            ) : (
              <div className="w-full h-full skeleton" />
            )}
          </div>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="font-display text-3xl sm:text-4xl font-bold text-slate-100"
        >
          {profile.displayName}
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-slate-500 font-mono text-sm mt-1"
        >
          @{profile.robloxUsername}
        </motion.p>

        {profile.tagline && (
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            className="text-slate-300 mt-3 max-w-md text-balance"
          >
            {profile.tagline}
          </motion.p>
        )}

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mt-4 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-850 border border-white/[0.06] text-xs text-slate-400"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-verified" />
          {profile.accountAge}
        </motion.div>
      </div>

      <StatsBar profile={profile} />
    </section>
  );
}

function StatsBar({ profile }: { profile: PortfolioProfile }) {
  const stats = [
    {
      label: "Total Visits",
      value: profile.stats.totalVisits,
      format: formatNumber,
    },
    {
      label: "Games",
      value: profile.stats.totalGames,
    },
    {
      label: "Avg Rating",
      value: profile.stats.avgRating,
      suffix: "%",
    },
    {
      label: "Live Players",
      value: profile.stats.livePlayers,
      format: formatNumber,
      live: true,
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.4 }}
      className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mt-10 max-w-2xl mx-auto"
    >
      {stats.map((stat) => (
        <div
          key={stat.label}
          className="card-default p-4 flex flex-col items-center gap-1"
        >
          <div className="flex items-center gap-1.5">
            {stat.live && stat.value > 0 && (
              <span className="w-1.5 h-1.5 rounded-full bg-verified animate-pulse" />
            )}
            <AnimatedCounter
              value={stat.value}
              formatter={stat.format}
              className="text-xl sm:text-2xl font-bold text-slate-100"
            />
            {stat.suffix && (
              <span className="text-xl sm:text-2xl font-bold text-slate-100 font-mono">
                {stat.suffix}
              </span>
            )}
          </div>
          <span className="text-[11px] text-slate-500 uppercase tracking-wider">
            {stat.label}
          </span>
        </div>
      ))}

      <p className="col-span-full text-center text-xs text-slate-600 mt-1">
        Last updated {formatRelativeTime(profile.lastUpdated)}
        {profile.cached && " · cached"}
      </p>
    </motion.div>
  );
}
