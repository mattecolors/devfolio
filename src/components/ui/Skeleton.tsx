import { cn } from "@/lib/utils";

interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className }: SkeletonProps) {
  return <div className={cn("skeleton rounded-lg", className)} />;
}

export function GameCardSkeleton() {
  return (
    <div className="surface-card rounded-xl overflow-hidden h-full flex flex-col">
      <Skeleton className="aspect-video w-full rounded-none" />
      <div className="p-4 space-y-3">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-1/4" />
        <div className="flex gap-3">
          <Skeleton className="h-3 w-14" />
          <Skeleton className="h-3 w-14" />
        </div>
        <Skeleton className="h-1 w-full" />
      </div>
    </div>
  );
}

export function ProfileHeroSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-24 w-24 rounded-full" />
      <Skeleton className="h-7 w-40" />
      <Skeleton className="h-4 w-28" />
      <div className="space-y-3 mt-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-8 w-48" />
        ))}
      </div>
    </div>
  );
}

export function StatsBarSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <Skeleton key={i} className="h-16 w-full" />
      ))}
    </div>
  );
}
