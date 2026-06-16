import { ProfileHeroSkeleton, GameCardSkeleton } from "@/components/ui/Skeleton";

export default function PreviewLoading() {
  return (
    <main className="noise-bg min-h-screen">
      <div className="bg-teal/10 border-b border-teal/20 px-4 py-2.5 text-center text-sm text-teal">
        Loading preview...
      </div>
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        <ProfileHeroSkeleton />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-8">
          {Array.from({ length: 6 }).map((_, i) => (
            <GameCardSkeleton key={i} />
          ))}
        </div>
      </div>
    </main>
  );
}
