"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { FeaturedDeveloper } from "@/lib/featured-developers";

interface FeaturedProfileCardProps {
  profile: FeaturedDeveloper;
}

export function FeaturedProfileCard({ profile }: FeaturedProfileCardProps) {
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [failedGameIcons, setFailedGameIcons] = useState<Set<number>>(
    () => new Set()
  );

  const showLetterAvatar = !profile.avatarUrl || avatarFailed;

  return (
    <Link
      href={`/preview/${profile.username}`}
      className="surface-card surface-card-hover rounded-xl p-5 block transition-transform duration-200 hover:-translate-y-1"
    >
      <div className="flex items-center gap-3 mb-4">
        {showLetterAvatar ? (
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center font-display font-bold text-sm text-white shrink-0"
            style={{ backgroundColor: profile.avatarBg }}
          >
            {profile.letter}
          </div>
        ) : (
          <Image
            src={profile.avatarUrl!}
            alt={profile.displayName}
            width={40}
            height={40}
            className="w-10 h-10 rounded-full object-cover shrink-0"
            onError={() => setAvatarFailed(true)}
          />
        )}
        <div className="min-w-0">
          <p className="font-display font-semibold text-[15px] text-content-1 truncate">
            {profile.displayName}
          </p>
          <p className="text-xs text-content-3 truncate">{profile.tagline}</p>
        </div>
      </div>

      <div className="flex gap-1.5 mb-4">
        {profile.gameIconUrls.map((iconUrl, i) => {
          const fallbackColor = profile.gameFallbackColors[i];
          const showPlaceholder = !iconUrl || failedGameIcons.has(i);

          if (showPlaceholder) {
            return (
              <div
                key={i}
                className="w-12 h-12 rounded-lg border border-line/50 shrink-0"
                style={{ backgroundColor: fallbackColor }}
              />
            );
          }

          return (
            <Image
              key={i}
              src={iconUrl}
              alt=""
              width={48}
              height={48}
              className="w-12 h-12 rounded-lg object-cover border border-line/50 shrink-0"
              onError={() =>
                setFailedGameIcons((prev) => new Set(prev).add(i))
              }
            />
          );
        })}
      </div>

      <span className="font-mono text-sm font-semibold text-content-1">
        {profile.visits} visits
      </span>
    </Link>
  );
}
