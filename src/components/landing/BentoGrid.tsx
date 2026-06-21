"use client";

import { motion } from "framer-motion";
import { formatNumber } from "@/lib/utils";

const EXAMPLE_PROFILES = [
  {
    username: "ScriptedGames",
    displayName: "Scripted",
    visits: 45_200_000,
    games: 8,
    accent: "#e2231a",
    gradient: "from-teal-500/20 to-slate-850",
  },
  {
    username: "PixelForge",
    displayName: "Pixel Forge",
    visits: 12_800_000,
    games: 4,
    accent: "#7c3aed",
    gradient: "from-violet-500/20 to-slate-850",
  },
  {
    username: "NeonStudios",
    displayName: "Neon Studios",
    visits: 89_500_000,
    games: 12,
    accent: "#f97316",
    gradient: "from-orange-500/20 to-slate-850",
  },
  {
    username: "ArcticDev",
    displayName: "Arctic",
    visits: 3_200_000,
    games: 3,
    accent: "#38bdf8",
    gradient: "from-sky-400/20 to-slate-850",
  },
];

export function BentoGrid() {
  return (
    <section className="py-20 sm:py-28 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-100">
            Built for developers who ship
          </h2>
          <p className="mt-3 text-slate-400 max-w-lg mx-auto">
            Every profile pulls live data from Roblox. Visits, ratings, and
            concurrent players — always current.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {EXAMPLE_PROFILES.map((profile, i) => (
            <motion.div
              key={profile.username}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ delay: i * 0.1 }}
              className="card-default p-5 group hover:border-white/[0.12] transition-colors duration-300"
            >
              <div
                className={`h-32 rounded-lg bg-gradient-to-br ${profile.gradient} mb-4 flex items-end p-4`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-full border-2 flex items-center justify-center text-xs font-bold font-mono"
                    style={{
                      borderColor: `${profile.accent}40`,
                      color: profile.accent,
                      background: `${profile.accent}10`,
                    }}
                  >
                    {profile.displayName[0]}
                  </div>
                  <div>
                    <p className="font-display font-semibold text-slate-100 text-sm">
                      {profile.displayName}
                    </p>
                    <p className="text-xs text-slate-500 font-mono">
                      @{profile.username}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex gap-4 text-xs font-mono">
                  <div>
                    <span className="text-slate-100 font-medium">
                      {formatNumber(profile.visits)}
                    </span>
                    <span className="text-slate-600 ml-1">visits</span>
                  </div>
                  <div>
                    <span className="text-slate-100 font-medium">
                      {profile.games}
                    </span>
                    <span className="text-slate-600 ml-1">games</span>
                  </div>
                </div>
                <span
                  className="text-[10px] uppercase tracking-wider font-medium"
                  style={{ color: profile.accent }}
                >
                  Live
                </span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
