import type { ReactNode } from "react";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { cn } from "@/lib/utils";

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  children,
  className,
  size = "lg",
}: {
  eyebrow?: string;
  title: ReactNode;
  subtitle?: ReactNode;
  children?: ReactNode;
  className?: string;
  size?: "lg" | "md";
}) {
  return (
    <header className={cn("relative overflow-hidden border-b border-line -mt-14 pt-14", className)}>
      <div className="absolute inset-0 blueprint pointer-events-none" aria-hidden />
      <div
        className="absolute left-1/2 -top-1/2 w-[900px] h-[600px] -translate-x-1/2 rounded-full pointer-events-none"
        style={{ background: "radial-gradient(closest-side, var(--glow), transparent)" }}
        aria-hidden
      />
      <div className={cn("relative max-w-6xl mx-auto px-4 sm:px-6", size === "lg" ? "pt-14 pb-12 sm:pt-20 sm:pb-14" : "pt-10 pb-8 sm:pt-14 sm:pb-10")}>
        <div className="df-rise">
          {eyebrow && <SectionLabel>{eyebrow}</SectionLabel>}
          <h1
            className={cn(
              "font-display font-semibold text-content-1 tracking-[-0.04em] leading-[1.02] text-balance",
              size === "lg" ? "text-[clamp(2.4rem,6vw,4.25rem)]" : "text-[clamp(2rem,4.5vw,3rem)]"
            )}
          >
            {title}
          </h1>
          {subtitle && <p className="mt-4 max-w-xl text-[15.5px] sm:text-base text-content-2 leading-relaxed">{subtitle}</p>}
        </div>
        {children && (
          <div className="df-rise mt-8" style={{ ["--d" as string]: 120 }}>
            {children}
          </div>
        )}
      </div>
    </header>
  );
}
