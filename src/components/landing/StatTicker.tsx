"use client";

const STATS = [
  { value: "2.4B+", label: "visits tracked" },
  { value: "30min", label: "cache refresh" },
  { value: "Live", label: "Roblox API stats" },
  { value: "Free", label: "to get started" },
];

export function StatTicker() {
  const items = [...STATS, ...STATS];

  return (
    <section className="border-t border-b border-line bg-surface-subtle overflow-hidden py-4">
      <div className="flex animate-ticker whitespace-nowrap">
        {items.map((stat, i) => (
          <div key={i} className="flex items-center gap-3 px-12 text-[15px]">
            <span className="font-mono font-semibold text-content-1 text-lg">
              {stat.value}
            </span>
            <span className="text-content-2">{stat.label}</span>
            <span className="text-content-3 mx-1">·</span>
          </div>
        ))}
      </div>
    </section>
  );
}
