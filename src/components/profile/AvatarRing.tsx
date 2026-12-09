"use client";

import { RobloxImage } from "@/components/ui/RobloxImage";

interface AvatarRingProps {
  src: string;
  alt: string;
  fallbackLetter: string;
  size?: number;
  className?: string;
  href?: string;
}

export function AvatarRing({ src, alt, fallbackLetter, size = 96, className, href }: AvatarRingProps) {
  const ringSize = size + 10;

  const content = (
    <div className={`group/av relative inline-flex ${className ?? ""}`} style={{ width: ringSize, height: ringSize }}>
      <div
        className="absolute -inset-6 rounded-full opacity-60 blur-2xl pointer-events-none"
        style={{ background: "radial-gradient(closest-side, var(--glow), transparent)" }}
        aria-hidden
      />
      <div
        className="absolute inset-0 rounded-full df-motion-off"
        style={{
          background: "conic-gradient(from 0deg, var(--accent), color-mix(in srgb, var(--accent) 20%, transparent), var(--accent))",
          animation: "df-sweep 8s linear infinite",
        }}
        aria-hidden
      />
      <div className="absolute inset-[3px] rounded-full bg-surface" aria-hidden />
      <div className="absolute inset-[5px] rounded-full overflow-hidden bg-surface-subtle">
        <RobloxImage
          src={src}
          alt={alt}
          fill
          fallbackLetter={fallbackLetter}
          className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/av:scale-110"
          priority
          sizes={`${size}px`}
        />
      </div>
    </div>
  );

  if (!href) return content;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      title="View Roblox profile"
    >
      {content}
    </a>
  );
}
