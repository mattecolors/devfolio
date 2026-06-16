export function HeroPreviewCard() {
  return (
    <div className="relative w-full max-w-[320px] mx-auto lg:mx-0 lg:ml-auto h-[340px]">
      {/* Back card */}
      <div
        className="absolute top-6 left-6 right-0 bg-surface-raised border border-line rounded-xl overflow-hidden -rotate-[6deg] shadow-[0_4px_24px_rgba(0,0,0,0.15)]"
        aria-hidden
      >
        <div className="aspect-video bg-zinc-800" />
        <div className="p-3 space-y-2">
          <div className="h-3 w-2/3 bg-zinc-700 rounded" />
          <div className="h-2 w-1/3 bg-zinc-800 rounded" />
        </div>
      </div>

      {/* Front card */}
      <div className="absolute inset-0 bg-surface-raised border border-line rounded-xl overflow-hidden -rotate-[3deg] shadow-[0_4px_24px_rgba(0,0,0,0.15)]">
        <div className="aspect-video bg-zinc-700 relative">
          <div className="absolute bottom-3 left-3 right-3">
            <div className="h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden">
              <div className="h-full w-[87%] bg-accent rounded-full" />
            </div>
            <p className="text-[10px] text-content-3 mt-1 font-mono">87% liked</p>
          </div>
        </div>

        <div className="p-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-display font-semibold text-[15px] text-content-1">
                Neon Obby
              </h3>
              <span className="inline-block mt-1 text-[10px] text-content-3 bg-surface-subtle px-2 py-0.5 rounded-full">
                Adventure
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 mt-2.5 text-[11px] font-mono text-content-2">
            <span>1.2M visits</span>
            <span className="text-content-3">·</span>
            <span>342 playing</span>
          </div>

          <div className="mt-3 pt-3 border-t border-line flex items-center justify-between">
            <span className="text-[10px] font-medium text-accent">Verified ✓</span>
            <span className="text-[11px] text-content-2">Play →</span>
          </div>
        </div>
      </div>
    </div>
  );
}
