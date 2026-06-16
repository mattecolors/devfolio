"use client";

import { Eye, Gamepad2, Star, Users } from "lucide-react";
import type { PortfolioProfile } from "@/types";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { formatNumber } from "@/lib/utils";

interface MobileStatsStripProps {
  profile: PortfolioProfile;
}

export function MobileStatsStrip({ profile }: MobileStatsStripProps) {
  const items = [
    { icon: Eye, value: profile.stats.totalVisits, format: formatNumber, label: "Visits" },
    { icon: Gamepad2, value: profile.stats.totalGames, label: "Games" },
    { icon: Star, value: profile.stats.avgRating, suffix: "%", label: "Rating" },
    { icon: Users, value: profile.stats.livePlayers, format: formatNumber, label: "Live" },
  ];

  return (
    <div className="lg:hidden sticky top-14 z-30 -mx-4 sm:-mx-6 px-4 sm:px-6 py-2.5 bg-surface-raised/95 border-b border-line backdrop-blur-sm">
      <div className="flex items-center justify-between gap-2 overflow-x-auto">
        {items.map((item) => (
          <div key={item.label} className="flex items-center gap-1.5 shrink-0">
            <item.icon size={14} className="text-content-3" strokeWidth={1.75} />
            <AnimatedCounter
              value={item.value}
              formatter={item.format}
              className="font-mono text-sm font-semibold text-content-1"
            />
            {item.suffix && (
              <span className="font-mono text-sm text-content-1">{item.suffix}</span>
            )}
            <span className="text-[10px] text-content-3">{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
