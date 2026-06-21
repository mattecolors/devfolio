const GENRE_COLORS: Record<string, string> = {
  Horror: "bg-red-500/10 text-red-400 border-red-500/20",
  Adventure: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  Simulation: "bg-violet-500/10 text-violet-400 border-violet-500/20",
  RPG: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  Fighting: "bg-orange-500/10 text-orange-400 border-orange-500/20",
  Comedy: "bg-sky-500/10 text-sky-400 border-sky-500/20",
  "Sci-Fi": "bg-blue-500/10 text-blue-400 border-blue-500/20",
  Fantasy: "bg-purple-500/10 text-purple-400 border-purple-500/20",
  Sports: "bg-lime-500/10 text-lime-400 border-lime-500/20",
  Building: "bg-slate-500/10 text-slate-400 border-slate-500/20",
  Military: "bg-stone-500/10 text-stone-400 border-stone-500/20",
  "Town and City": "bg-cyan-500/10 text-cyan-400 border-cyan-500/20",
};

export function genrePillClass(genre: string | null): string {
  if (!genre) return "bg-surface-subtle text-content-3 border-line/50";
  return (
    GENRE_COLORS[genre] ??
    "bg-accent-subtle text-accent border-accent/20"
  );
}
