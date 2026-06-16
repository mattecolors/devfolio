"use client";

import type { PortfolioProfile } from "@/types";
import { ProfileHero } from "@/components/profile/ProfileHero";
import { GameGrid } from "@/components/profile/GameGrid";
import { Watermark } from "@/components/profile/Watermark";
import { ShareButton } from "@/components/profile/ShareButton";

interface ProfileViewProps {
  profile: PortfolioProfile;
  loading?: boolean;
  isPreview?: boolean;
}

export function ProfileView({
  profile,
  loading,
  isPreview = false,
}: ProfileViewProps) {
  const accent = profile.theme.accentColor;

  return (
    <div
      className="min-h-screen noise-bg"
      style={
        {
          "--accent": accent,
          "--accent-rgb": hexToRgb(accent),
        } as React.CSSProperties
      }
    >
      <div className="absolute inset-0 bg-gradient-to-b from-slate-900/50 via-transparent to-transparent pointer-events-none" />

      {isPreview && (
        <div className="relative z-10 bg-teal/10 border-b border-teal/20 px-4 py-2.5 text-center text-sm text-teal">
          Preview mode — this is how your DevFolio would look
        </div>
      )}

      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 pb-24">
        <ProfileHero profile={profile} />

        {profile.bio && (
          <div className="card-default p-5 mb-8 max-w-2xl mx-auto">
            <p className="text-slate-300 text-sm leading-relaxed text-center">
              {profile.bio}
            </p>
          </div>
        )}

        <div className="mb-6 flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-slate-200">
            Games
            <span className="ml-2 text-sm font-mono text-slate-500">
              {profile.games.length}
            </span>
          </h2>
          <ShareButton
            username={profile.robloxUsername}
            displayName={profile.displayName}
          />
        </div>

        <GameGrid
          games={profile.games}
          theme={profile.theme}
          loading={loading}
        />
      </div>

      <Watermark />
    </div>
  );
}

function hexToRgb(hex: string): string {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!result) return "0, 212, 170";
  return `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}`;
}
