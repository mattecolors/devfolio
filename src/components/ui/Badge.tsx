import { cn } from "@/lib/utils";

interface BadgeProps {
  variant: "verified" | "claimed";
  className?: string;
}

export function Badge({ variant, className }: BadgeProps) {
  if (variant === "verified") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium uppercase tracking-wider",
          "bg-verified-subtle text-verified border border-verified/25",
          className
        )}
      >
        <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor">
          <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
        </svg>
        Verified
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium uppercase tracking-wider",
        "bg-slate-700/50 text-slate-400 border border-white/[0.06]",
        className
      )}
    >
      Claimed
    </span>
  );
}
