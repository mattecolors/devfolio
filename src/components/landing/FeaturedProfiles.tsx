"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { hashInitialColor } from "@/lib/utils";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { Skeleton } from "@/components/ui/Skeleton";

const PROFILES = [
  {
    name: "Vortex Studios",
    username: "vortexstudios",
    tagline: "Horror & simulation games",
    visits: "24.6M",
    games: ["bg-zinc-700", "bg-zinc-600", "bg-zinc-800"] as const,
  },
  {
    name: "ObbyKing",
    username: "obbyking",
    tagline: "Obbies with 100M+ plays",
    visits: "112M",
    games: ["bg-zinc-600", "bg-zinc-800", "bg-zinc-700"] as const,
  },
  {
    name: "Luna Dev",
    username: "lunadev",
    tagline: "Roleplay & social experiences",
    visits: "8.3M",
    games: ["bg-zinc-800", "bg-zinc-700", "bg-zinc-600"] as const,
  },
];

function ProfileCardSkeleton() {
  return (
    <div className="surface-card rounded-xl p-5">
      <div className="flex items-center gap-3 mb-4">
        <Skeleton className="w-10 h-10 rounded-full shrink-0" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-3 w-36" />
        </div>
      </div>
      <div className="flex gap-1.5 mb-4">
        <Skeleton className="w-10 h-10 rounded-md" />
        <Skeleton className="w-10 h-10 rounded-md" />
        <Skeleton className="w-10 h-10 rounded-md" />
      </div>
      <Skeleton className="h-4 w-24" />
    </div>
  );
}

export function FeaturedProfiles() {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 400);
    return () => clearTimeout(timer);
  }, []);

  return (
    <section className="py-14 sm:py-16 px-4 sm:px-6 border-b border-line">
      <div className="max-w-5xl mx-auto">
        <SectionLabel>Featured developers</SectionLabel>
        <h2 className="font-display font-bold text-section text-content-1 mb-8">
          Built by developers like you
        </h2>

        <div className="grid sm:grid-cols-3 gap-4">
          {loading
            ? PROFILES.map((p) => <ProfileCardSkeleton key={p.username} />)
            : PROFILES.map((profile) => {
                const avatar = hashInitialColor(profile.name[0]);
                return (
                  <Link
                    key={profile.username}
                    href="/#get-started"
                    className="group surface-card surface-card-hover rounded-xl p-5 block"
                  >
                    <div className="flex items-center gap-3 mb-4">
                      <div
                        className="w-10 h-10 rounded-full border border-line flex items-center justify-center font-display font-bold text-sm shrink-0"
                        style={{
                          backgroundColor: avatar.bg,
                          color: avatar.text,
                        }}
                      >
                        {profile.name[0]}
                      </div>
                      <div className="min-w-0">
                        <p className="font-display font-semibold text-[15px] text-content-1 truncate">
                          {profile.name}
                        </p>
                        <p className="text-xs text-content-3 truncate">
                          {profile.tagline}
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-1.5 mb-4">
                      {profile.games.map((color, i) => (
                        <div
                          key={i}
                          className={`w-10 h-10 rounded-md border border-line ${color}`}
                        />
                      ))}
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="font-mono text-sm font-semibold text-content-1">
                        {profile.visits} visits
                      </span>
                      <span className="text-sm text-accent opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                        View profile →
                      </span>
                    </div>
                  </Link>
                );
              })}
        </div>
      </div>
    </section>
  );
}
