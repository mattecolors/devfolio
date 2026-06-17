"use client";

import { motion } from "framer-motion";
import type { PortfolioProfile, SyncProgress } from "@/types";

interface SyncProgressBarProps {
  profile: PortfolioProfile;
  syncing?: boolean;
}

function resolveProgress(
  profile: PortfolioProfile,
  syncing: boolean
): SyncProgress | null {
  if (profile.syncProgress) return profile.syncProgress;
  if (syncing && profile.games.length === 0) {
    return {
      phase: "loading_solo",
      soloGamesLoaded: 0,
      groupsTotal: 0,
      groupsProcessed: 0,
      gamesFoundSoFar: 0,
    };
  }
  return null;
}

export function SyncProgressBar({ profile, syncing = false }: SyncProgressBarProps) {
  const progress = resolveProgress(profile, syncing);
  if (!progress || progress.phase === "complete") return null;
  if (profile.groupSyncStatus === "complete") return null;

  if (progress.phase === "loading_solo") {
    return (
      <div className="mb-4">
        <p className="text-xs text-content-2">Loading your games...</p>
      </div>
    );
  }

  const total = progress.groupsTotal || 1;
  const processed = progress.groupsProcessed;
  const pct = Math.min(100, Math.round((processed / total) * 100));

  return (
    <div className="mb-4 space-y-2">
      <p className="text-xs text-content-2">
        Checking your groups for dev contributions... ({processed} of {total})
      </p>
      <div className="h-1 w-full rounded-full bg-surface-subtle overflow-hidden border border-line">
        <motion.div
          className="h-full bg-info rounded-full"
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.4, ease: "easeOut" }}
        />
      </div>
    </div>
  );
}
