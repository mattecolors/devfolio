import { useId } from "react";
import { cn } from "@/lib/utils";

/** DevFolio mark: a fanned stack of portfolio cards, the front one showing a rising stat. */
export function LogoMark({ className }: { className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 32 32" className={cn("w-8 h-8 shrink-0", className)} aria-hidden>
      <defs>
        <linearGradient id={`dfg${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#6d8cff" />
          <stop offset="1" stopColor="#2346e8" />
        </linearGradient>
      </defs>
      <rect x="3.6" y="3.2" width="15.5" height="21" rx="4.2" fill="#335fff" opacity=".32" transform="rotate(-16 11.35 13.7)" />
      <rect x="6.6" y="4.6" width="15.5" height="21" rx="4.2" fill="#335fff" opacity=".62" transform="rotate(-6 14.35 15.1)" />
      <g transform="rotate(5 17.6 16.8)">
        <rect x="9.8" y="6.3" width="15.6" height="21" rx="4.2" fill={`url(#dfg${id})`} />
        <rect x="13.3" y="17.6" width="2.3" height="5.4" rx="1.15" fill="#fff" />
        <rect x="16.45" y="14" width="2.3" height="9" rx="1.15" fill="#fff" />
        <rect x="19.6" y="10.4" width="2.3" height="12.6" rx="1.15" fill="#fff" />
      </g>
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("group/logo inline-flex items-center gap-2 text-content-1", className)}>
      <span className="transition-transform duration-500 ease-[cubic-bezier(0.34,1.4,0.64,1)] group-hover/logo:-rotate-6 group-hover/logo:scale-105">
        <LogoMark />
      </span>
      <span className="font-display text-[16px] font-semibold tracking-[-0.03em]">
        Dev<span className="text-content-2">Folio</span>
      </span>
    </span>
  );
}
