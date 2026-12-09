"use client";

import { Eye, Gamepad2, Star, Users, RefreshCw, CheckCircle2, BadgeCheck } from "lucide-react";
import {
  Twitter,
  Youtube,
  Github,
  Globe,
  MessageCircle,
} from "lucide-react";
import type { PortfolioProfile, SocialLinks, SocialPlatformId } from "@/types";
import {
  normalizeSocialConnection,
  socialDisplayLabel,
  socialHref,
} from "@/lib/social-links";
import { robloxProfileUrl } from "@/lib/profile-path";
import { AvatarRing } from "@/components/profile/AvatarRing";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { ShareButton } from "@/components/profile/ShareButton";
import { Button } from "@/components/ui/Button";
import { formatNumber, formatRelativeTime, cn } from "@/lib/utils";

interface ProfileSidebarProps {
  profile: PortfolioProfile;
  onShare: () => void;
  onShareError?: () => void;
  loading?: boolean;
  syncing?: boolean;
  statsFlash?: boolean;
  onRefresh?: () => void;
  refreshing?: boolean;
}

const SOCIAL_CONFIG: {
  key: SocialPlatformId;
  label: string;
  icon: typeof Twitter;
}[] = [
  { key: "twitter", label: "X", icon: Twitter },
  { key: "discord", label: "Discord", icon: MessageCircle },
  { key: "youtube", label: "YouTube", icon: Youtube },
  { key: "github", label: "GitHub", icon: Github },
  { key: "website", label: "Website", icon: Globe },
];


export function ProfileSidebar({
  profile,
  onShare,
  onShareError,
  loading = false,
  syncing = false,
  statsFlash = false,
  onRefresh,
  refreshing = false,
}: ProfileSidebarProps) {
  const stats = [
    {
      icon: Eye,
      value: profile.stats.totalVisits,
      label: "Total visits",
      format: formatNumber,
    },
    {
      icon: Gamepad2,
      value: profile.stats.totalGames,
      label: "Games showcased",
    },
    {
      icon: Star,
      value: profile.stats.avgRating,
      label: "Avg rating",
      suffix: "%",
    },
    {
      icon: Users,
      value: profile.stats.livePlayers,
      label: "Live players",
      format: formatNumber,
    },
  ];

  const socialLinks = profile.theme.socialLinks as SocialLinks;

  const hasVerified = profile.games.some((g) => g.verificationStatus === "verified");

  return (
    <aside className="lg:sticky lg:top-20 lg:self-start">
      <div className="relative rounded-3xl border border-line bg-[color-mix(in_srgb,var(--bg-raised)_80%,transparent)] backdrop-blur-xl p-6 shadow-[0_30px_80px_-40px_rgba(0,0,0,0.6)]">
        <div className="flex flex-col items-center lg:items-start text-center lg:text-left">
          <AvatarRing
            src={profile.avatarUrl}
            alt={profile.displayName}
            fallbackLetter={profile.robloxUsername[0] ?? "?"}
            size={92}
            className="mb-5"
            href={robloxProfileUrl(profile.robloxId)}
          />

          <h1 className="flex items-center gap-1.5 font-display font-semibold text-[26px] tracking-[-0.03em] text-content-1 leading-tight">
            {profile.displayName}
            {hasVerified && <BadgeCheck size={20} className="text-accent shrink-0" aria-label="Has verified games" />}
          </h1>
          <p className="font-mono text-[13px] text-content-3 mt-1">@{profile.robloxUsername}</p>

          {profile.tagline && (
            <p className="text-[15px] text-content-1 mt-3 leading-relaxed">{profile.tagline}</p>
          )}

          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-1.5 mt-4">
            <span className="text-[11.5px] text-content-2 bg-surface-subtle px-2.5 py-1 rounded-full">
              Since {profile.memberSinceYear}
            </span>
            <span className="text-[11.5px] text-content-2 bg-surface-subtle px-2.5 py-1 rounded-full">
              {profile.stats.totalGames} games
            </span>
          </div>

          {profile.bio && (
            <p className="text-sm text-content-2 mt-4 leading-[1.7] hidden lg:block">{profile.bio}</p>
          )}
        </div>

        <div className="mt-6 grid grid-cols-2 gap-2">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl bg-surface-subtle px-3.5 py-3 transition-colors duration-300 hover:bg-accent-subtle"
            >
              <stat.icon size={14} className="text-accent mb-2" strokeWidth={2} />
              <div className="flex items-baseline gap-0.5">
                {loading ? (
                  <div className="h-7 w-16 skeleton rounded-md" />
                ) : (
                  <AnimatedCounter
                    value={stat.value}
                    formatter={stat.format}
                    flash={statsFlash}
                    live={syncing}
                    className="font-mono text-[22px] font-semibold text-content-1 leading-none tracking-tight"
                  />
                )}
                {!loading && stat.suffix && (
                  <span className="font-mono text-sm font-semibold text-content-2">{stat.suffix}</span>
                )}
              </div>
              <span className="text-[11.5px] text-content-3 mt-1 block">{stat.label}</span>
            </div>
          ))}
        </div>

        <div className="mt-6 hidden lg:block">
          <div className="flex flex-wrap gap-1.5">
            {SOCIAL_CONFIG.map(({ key, label, icon: Icon }) => {
              const conn = normalizeSocialConnection(socialLinks[key]);
              const href = conn ? socialHref(conn, key) : null;
              const displayLabel = conn ? socialDisplayLabel(conn, key) : null;
              if (!conn) return null;

              const inner = (
                <>
                  <Icon size={15} strokeWidth={1.75} />
                  {conn.verified && (
                    <CheckCircle2 size={11} className="absolute -top-1 -right-1 text-accent bg-surface-raised rounded-full" />
                  )}
                </>
              );
              const cls =
                "relative w-9 h-9 rounded-xl border border-line bg-surface-subtle flex items-center justify-center text-content-2 hover:text-content-1 hover:border-accent hover:-translate-y-0.5 transition-all duration-300";
              const title = `${label}: ${displayLabel}${conn.verified ? " (verified)" : ""}`;

              return href ? (
                <a key={key} href={href} target="_blank" rel="noopener noreferrer" className={cls} title={title}>
                  {inner}
                </a>
              ) : (
                <span key={key} className={cls} title={title}>
                  {inner}
                </span>
              );
            })}
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-line flex flex-wrap items-center gap-2">
          {onRefresh && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onRefresh}
              disabled={refreshing}
              className="gap-1.5 border border-line text-xs h-8 hover:bg-surface-subtle"
            >
              <RefreshCw size={12} className={refreshing ? "animate-spin" : ""} />
              {refreshing ? "Refreshing" : "Refresh"}
            </Button>
          )}
          <ShareButton onCopied={onShare} onError={onShareError} className="h-8 text-xs" />
          <p className="w-full text-[11.5px] text-content-3 mt-1">
            {!syncing && profile.lastUpdated ? (
              <>
                Synced {formatRelativeTime(profile.lastUpdated)}
                {profile.cached && " · cached"}
              </>
            ) : null}
          </p>
        </div>
      </div>
    </aside>
  );
}
