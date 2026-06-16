"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import type { PortfolioProfile } from "@/types";
import { ProfileView } from "@/components/profile/ProfileView";
import { ProfileHeroSkeleton } from "@/components/ui/Skeleton";
import { GameCardSkeleton } from "@/components/ui/Skeleton";
import { Button } from "@/components/ui/Button";
import { MobileNav } from "@/components/layout/MobileNav";

export default function PreviewProfilePage() {
  const params = useParams();
  const username = params.username as string;
  const [profile, setProfile] = useState<PortfolioProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchProfile() {
      setLoading(true);
      setError("");
      try {
        const res = await fetch(`/api/profile/${encodeURIComponent(username)}`);
        if (!res.ok) {
          const data = await res.json();
          setError(data.error ?? "Failed to load profile");
          setLoading(false);
          return;
        }
        const data = await res.json();
        setProfile(data);
      } catch {
        setError("Failed to connect. Try again.");
      }
      setLoading(false);
    }

    if (username) fetchProfile();
  }, [username]);

  if (loading) {
    return (
      <main className="noise-bg min-h-screen">
        <div className="bg-teal/10 border-b border-teal/20 px-4 py-2.5 text-center text-sm text-teal">
          Loading preview...
        </div>
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <ProfileHeroSkeleton />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-8">
            {Array.from({ length: 6 }).map((_, i) => (
              <GameCardSkeleton key={i} />
            ))}
          </div>
        </div>
      </main>
    );
  }

  if (error || !profile) {
    return (
      <main className="noise-bg min-h-screen flex items-center justify-center px-4">
        <div className="card-default p-8 text-center max-w-md">
          <p className="text-slate-300 mb-2">Couldn&apos;t find @{username}</p>
          <p className="text-sm text-slate-500 mb-6">{error}</p>
          <Link href="/preview">
            <Button>Try another username</Button>
          </Link>
        </div>
      </main>
    );
  }

  return (
    <>
      <div className="fixed top-0 inset-x-0 z-50 glass-strong border-b border-white/[0.06]">
        <div className="max-w-5xl mx-auto px-4 h-12 flex items-center justify-between">
          <Link
            href="/preview"
            className="text-sm text-slate-400 hover:text-slate-200 transition-colors"
          >
            ← Back
          </Link>
          <Link href={`/${username}`}>
            <Button size="sm" variant="outline">
              View shareable URL
            </Button>
          </Link>
        </div>
      </div>
      <div className="pt-12">
        <ProfileView profile={profile} isPreview />
      </div>
      <MobileNav />
    </>
  );
}
