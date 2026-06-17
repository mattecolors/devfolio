"use client";

import { Eye, Gamepad2, Star, Users, RefreshCw, CheckCircle2 } from "lucide-react";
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

const STAT_ICON_COLORS = [
  "text-accent",
  "text-info",
  "text-warm",
  "text-accent",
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

  return (
    <aside className="lg:sticky lg:top-20 lg:self-start">
      <div className="flex flex-col items-center lg:items-start text-center lg:text-left">
        <AvatarRing
          src={profile.avatarUrl}
          alt={profile.displayName}
          fallbackLetter={profile.robloxUsername[0] ?? "?"}
          size={104}
          className="mb-5"
          href={robloxProfileUrl(profile.robloxId)}
        />

        <h1 className="font-display font-bold text-2xl text-content-1">
          {profile.displayName}
        </h1>
        <p className="font-mono text-sm text-accent mt-1">
          @{profile.robloxUsername}
        </p>

        {profile.tagline && (
          <p className="text-[15px] text-content-2 mt-3 leading-relaxed max-w-[260px]">
            {profile.tagline}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2 mt-3">
          <span className="text-[11px] text-content-3 bg-surface-subtle px-2.5 py-1 rounded-full border border-line">
            Member since {profile.memberSinceYear}
          </span>
          <span className="text-[11px] text-content-3 bg-surface-subtle px-2.5 py-1 rounded-full border border-line">
            {profile.stats.totalGames} games showcased
          </span>
        </div>

        {profile.bio && (
          <p className="text-sm text-content-2 mt-4 leading-[1.7] hidden lg:block max-w-[260px]">
            {profile.bio}
          </p>
        )}
      </div>

      <div className="mt-8 space-y-6">
        {stats.map((stat, i) => (
          <div key={stat.label} className="flex items-start gap-3">
            <stat.icon
              size={18}
              className={`${STAT_ICON_COLORS[i]} shrink-0 mt-1.5`}
              strokeWidth={1.75}
            />
            <div>
              <div className="flex items-baseline gap-1">
                {loading ? (
                  <div className="h-9 w-28 skeleton rounded-md" />
                ) : (
                  <AnimatedCounter
                    value={stat.value}
                    formatter={stat.format}
                    flash={statsFlash}
                    live={syncing}
                    className="font-mono text-[36px] font-semibold text-content-1 leading-none tracking-tight"
                  />
                )}
                {!loading && stat.suffix && (
                  <span className="font-mono text-xl font-semibold text-content-1">
                    {stat.suffix}
                  </span>
                )}
              </div>
              <span className="text-sm text-content-3 mt-1 block">
                {stat.label}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 hidden lg:block">
        <p className="text-[11px] uppercase tracking-wider text-content-3 mb-3">
          Social
        </p>
        <div className="flex flex-wrap gap-2">
          {SOCIAL_CONFIG.map(({ key, label, icon: Icon }) => {
            const conn = normalizeSocialConnection(socialLinks[key]);
            const href = conn ? socialHref(conn, key) : null;
            const displayLabel = conn
              ? socialDisplayLabel(conn, key)
              : null;

            return (
              <div
                key={key}
                className={cn(
                  "w-9 h-9 rounded-lg border flex items-center justify-center relative",
                  conn
                    ? conn.verified
                      ? "border-accent/40 bg-accent/10"
                      : "border-line bg-surface-subtle"
                    : "border-line bg-surface-subtle opacity-50"
                )}
                title={
                  conn
                    ? `${label}: ${displayLabel}${conn.verified ? " (verified)" : ""}`
                    : `${label} (not connected)`
                }
              >
                {conn?.verified && (
                  <CheckCircle2
                    size={10}
                    className="absolute -top-1 -right-1 text-accent bg-surface-raised rounded-full"
                  />
                )}
                {href ? (
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-content-2 hover:text-content-1 transition-colors"
                  >
                    <Icon size={16} strokeWidth={1.75} />
                  </a>
                ) : conn ? (
                  <Icon size={16} className="text-content-2" strokeWidth={1.75} />
                ) : (
                  <Icon size={16} className="text-content-3/40" strokeWidth={1.75} />
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <p className="text-xs text-content-3">
          {!syncing && profile.lastUpdated ? (
            <>
              Last synced {formatRelativeTime(profile.lastUpdated)}
              {profile.cached && " · cached"}
            </>
          ) : null}
        </p>
        {onRefresh && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onRefresh}
            disabled={refreshing}
            className="gap-1.5 border border-line text-xs h-8"
          >
            <RefreshCw
              size={12}
              className={refreshing ? "animate-spin" : ""}
            />
            {refreshing ? "Refreshing..." : "Refresh"}
          </Button>
        )}
        <ShareButton onCopied={onShare} onError={onShareError} />
      </div>
    </aside>
  );
}
