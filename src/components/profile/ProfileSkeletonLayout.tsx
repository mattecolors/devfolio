import { ProfileHeroSkeleton, GameCardSkeleton } from "@/components/ui/Skeleton";

export function ProfileSkeletonLayout() {
  return (
    <main className="min-h-[calc(100dvh-3.5rem)] bg-surface">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 lg:py-14">
        <div className="lg:grid lg:grid-cols-[280px_1fr] lg:gap-12">
          <ProfileHeroSkeleton />
          <div className="mt-8 lg:mt-0">
            <div className="flex gap-2 mb-6">
              <div className="h-7 w-20 skeleton rounded-full" />
              <div className="h-7 w-32 skeleton rounded-full" />
            </div>
            <div className="flex gap-2 mb-4 overflow-hidden">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-8 w-20 skeleton rounded-full shrink-0" />
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <GameCardSkeleton key={i} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
