"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { RobloxImage } from "@/components/ui/RobloxImage";
import type { FeaturedDeveloper } from "@/lib/featured-developers";

interface FeaturedProfileCardProps {
  profile: FeaturedDeveloper;
}

export function FeaturedProfileCard({ profile }: FeaturedProfileCardProps) {
  const onMove = (e: React.PointerEvent<HTMLAnchorElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
  };

  return (
    <Link
      prefetch={false}
      href={`/preview/${profile.username}`}
      onPointerMove={onMove}
      className="spot-card group block p-5"
    >
      <div className="flex items-center gap-3">
        {profile.avatarUrl ? (
          <RobloxImage
            src={profile.avatarUrl}
            alt={profile.displayName}
            width={44}
            height={44}
            fallbackLetter={profile.letter}
            fallbackColor={profile.avatarBg}
            className="w-11 h-11 rounded-full object-cover shrink-0 bg-surface-subtle"
          />
        ) : (
          <div
            className="w-11 h-11 rounded-full flex items-center justify-center font-display font-bold text-sm text-white shrink-0"
            style={{ backgroundColor: profile.avatarBg }}
          >
            {profile.letter}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="font-display font-semibold text-[15px] text-content-1 truncate">{profile.displayName}</p>
          <p className="text-xs text-content-3 truncate">{profile.tagline}</p>
        </div>
        <ArrowUpRight
          size={18}
          className="text-content-3 opacity-0 -translate-x-1 translate-y-1 group-hover:opacity-100 group-hover:translate-x-0 group-hover:translate-y-0 group-hover:text-accent transition-all duration-300"
        />
      </div>

      <div className="flex gap-2 mt-5">
        {profile.gameIconUrls.map((iconUrl, i) => (
          <span
            key={i}
            className="block transition-transform duration-500 ease-[cubic-bezier(0.34,1.4,0.64,1)] group-hover:-translate-y-1"
            style={{ transitionDelay: `${i * 40}ms` }}
          >
            <RobloxImage
              src={iconUrl ?? ""}
              alt=""
              width={56}
              height={56}
              fallbackLetter={profile.letter}
              fallbackColor={profile.gameFallbackColors[i]}
              className="w-14 h-14 rounded-xl object-cover border border-line shrink-0"
            />
          </span>
        ))}
      </div>

      <div className="mt-5 pt-4 border-t border-line flex items-baseline justify-between">
        <span className="text-xs text-content-3">Visits</span>
        <span className="font-mono text-[15px] font-semibold text-content-1">{profile.visits}</span>
      </div>
    </Link>
  );
}
