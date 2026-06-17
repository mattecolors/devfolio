"use client";

import { motion } from "framer-motion";
import type { PortfolioProfile } from "@/types";

interface SyncProgressBarProps {
  profile: PortfolioProfile;
}

export function SyncProgressBar({ profile }: SyncProgressBarProps) {
  const progress = profile.syncProgress;
  if (!progress || profile.groupSyncStatus === "complete") return null;

  const total = progress.membershipsTotal || 1;
  const checked = progress.membershipsVerified;
  const pct = Math.min(100, Math.round((checked / total) * 100));

  return (
    <div className="mb-4 space-y-2">
      <div className="flex items-center justify-between gap-3 text-xs text-content-2">
        <span>
          Syncing… {checked}/{total} groups checked
          {progress.qualifyingGroupsTotal > 0 && (
            <span className="text-content-3">
              {" "}
              · {progress.groupsFetched}/{progress.qualifyingGroupsTotal} loaded
            </span>
          )}
        </span>
        <span className="font-mono text-content-3">{pct}%</span>
      </div>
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
