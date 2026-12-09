import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("w-7 h-7 shrink-0", className)} aria-hidden>
      <rect width="32" height="32" rx="9" className="fill-accent" />
      <path d="M10 8.5h6.2c4.6 0 7.8 3 7.8 7.5s-3.2 7.5-7.8 7.5H10z" fill="#fff" />
      <path d="M14 12.5h2c2.3 0 3.8 1.4 3.8 3.5s-1.5 3.5-3.8 3.5h-2z" className="fill-accent" />
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-display font-semibold tracking-tight text-content-1", className)}>
      <LogoMark />
      <span className="text-[15px]">DevFolio</span>
    </span>
  );
}
