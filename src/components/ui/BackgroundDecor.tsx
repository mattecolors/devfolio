export function BackgroundDecor() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      <div className="absolute inset-0 bg-mesh-gradient opacity-[0.35] dark:opacity-[0.2]" />
      <div className="absolute top-[12%] left-[8%] w-16 h-16 border border-accent/10 rounded-lg rotate-12 animate-float-slow" />
      <div className="absolute top-[35%] right-[10%] w-10 h-10 border border-sky-400/10 rounded-full animate-float-slower" />
      <div className="absolute bottom-[20%] left-[15%] w-8 h-8 border border-amber-400/10 rounded-full animate-float-slow" />
      <div className="absolute bottom-[30%] right-[18%] w-20 h-20 border border-line/30 rounded-xl -rotate-6 animate-float-slower" />
    </div>
  );
}
