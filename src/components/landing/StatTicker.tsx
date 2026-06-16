"use client";

import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { formatNumber } from "@/lib/utils";

const STATS = [
  { label: "Total visits showcased", value: 2_400_000_000, format: formatNumber },
  { label: "Developers on DevFolio", value: 1_247 },
  { label: "Games tracked live", value: 8_432, format: formatNumber },
  { label: "Profiles shared this week", value: 342 },
];

export function StatTicker() {
  const items = [...STATS, ...STATS];

  return (
    <section className="border-y border-white/[0.04] bg-slate-900/50 overflow-hidden py-4">
      <div className="flex animate-ticker whitespace-nowrap">
        {items.map((stat, i) => (
          <div
            key={i}
            className="flex items-center gap-3 px-8 text-sm"
          >
            <AnimatedCounter
              value={stat.value}
              formatter={stat.format}
              className="text-teal font-bold text-base"
            />
            <span className="text-slate-500">{stat.label}</span>
            <span className="text-slate-700 mx-4">·</span>
          </div>
        ))}
      </div>
    </section>
  );
}
