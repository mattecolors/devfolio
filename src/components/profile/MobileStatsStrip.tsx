"use client";

import { Eye, Gamepad2, Star, Users } from "lucide-react";
import type { PortfolioProfile } from "@/types";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { formatNumber } from "@/lib/utils";

interface MobileStatsStripProps {
  profile: PortfolioProfile;
  loading?: boolean;
  syncing?: boolean;
  statsFlash?: boolean;
  stickyTop?: string;
}

export function MobileStatsStrip({
  profile,
  loading = false,
  syncing = false,
  statsFlash = false,
  stickyTop = "top-0",
}: MobileStatsStripProps) {
  const items = [
    {
      icon: Eye,
      value: profile.stats.totalVisits,
      format: formatNumber,
      label: "Visits",
      color: "text-accent",
    },
    {
      icon: Gamepad2,
      value: profile.stats.totalGames,
      label: "Games",
      color: "text-info",
    },
    {
      icon: Star,
      value: profile.stats.avgRating,
      suffix: "%",
      label: "Rating",
      color: "text-warm",
    },
    {
      icon: Users,
      value: profile.stats.livePlayers,
      format: formatNumber,
      label: "Live",
      color: "text-accent",
    },
  ];

  return (
    <div
      className={`lg:hidden sticky ${stickyTop} z-30 -mx-4 sm:-mx-6 px-4 sm:px-6 py-2.5 bg-surface-raised/95 border-b border-line backdrop-blur-sm`}
    >
      <div className="flex items-center justify-between gap-2 overflow-x-auto">
        {items.map((item) => (
          <div key={item.label} className="flex items-center gap-1.5 shrink-0">
            <item.icon
              size={14}
              className={item.color}
              strokeWidth={1.75}
            />
            <AnimatedCounter
              value={item.value}
              formatter={item.format}
              loading={loading}
              flash={statsFlash}
              live={syncing}
              className="font-mono text-sm font-semibold text-content-1"
            />
            {!loading && item.suffix && (
              <span className="font-mono text-sm text-content-1">
                {item.suffix}
              </span>
            )}
            <span className="text-[10px] text-content-3">{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
