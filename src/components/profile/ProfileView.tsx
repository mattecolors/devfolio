"use client";

import { useMemo, useState, useCallback, useEffect } from "react";
import type { PortfolioProfile } from "@/types";
import { ProfileSidebar } from "@/components/profile/ProfileSidebar";
import { GameGrid } from "@/components/profile/GameGrid";
import { GameFilterBar } from "@/components/profile/GameFilterBar";
import { MobileStatsStrip } from "@/components/profile/MobileStatsStrip";
import { PreviewHeaderBar } from "@/components/profile/PreviewHeaderBar";
import { ClaimNudge } from "@/components/profile/ClaimNudge";
import { ProfileThemeWrapper } from "@/components/profile/ProfileThemeWrapper";
import { Watermark } from "@/components/profile/Watermark";
import { ShareButton } from "@/components/profile/ShareButton";
import { SyncProgressBar } from "@/components/profile/SyncProgressBar";
import { Toast } from "@/components/ui/Toast";
import { ScrollToTop } from "@/components/ui/ScrollToTop";
import Link from "next/link";
import {
  filterAndSortGames,
  type FilterOption,
  type SortOption,
} from "@/lib/game-filters";
import { formatRelativeTime } from "@/lib/utils";

interface ProfileViewProps {
  profile: PortfolioProfile;
  loading?: boolean;
  syncing?: boolean;
  newGameIds?: Set<string>;
  statsBump?: number;
  isPreview?: boolean;
  showClaimBanner?: boolean;
  onRefresh?: () => void;
  refreshing?: boolean;
}

export function ProfileView({
  profile: initialProfile,
  loading,
  syncing = false,
  newGameIds,
  statsBump = 0,
  isPreview = false,
  showClaimBanner = false,
  onRefresh,
  refreshing = false,
}: ProfileViewProps) {
  const [profile, setProfile] = useState(initialProfile);
  const [sort, setSort] = useState<SortOption>("visits-desc");
  const [filter, setFilter] = useState<FilterOption>("all");
  const [search, setSearch] = useState("");
  const [includeGroupGames, setIncludeGroupGames] = useState(
    initialProfile.theme.includeGroupGames
  );
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState("Link copied!");
  const [statsFlash, setStatsFlash] = useState(false);
  const [localRefreshing, setLocalRefreshing] = useState(false);

  useEffect(() => {
    setProfile(initialProfile);
  }, [initialProfile]);

  useEffect(() => {
    if (statsBump > 0) {
      setStatsFlash(true);
      const timer = setTimeout(() => setStatsFlash(false), 300);
      return () => clearTimeout(timer);
    }
  }, [statsBump]);

  const isRefreshing = refreshing || localRefreshing;
  const isSyncing =
    syncing ||
    profile.groupSyncStatus === "syncing" ||
    profile.groupSyncStatus === "partial";

  const showStats = profile.games.length > 0;
  const statsLoading = loading && !showStats;

  const skeletonCount = useMemo(() => {
    if (!isSyncing || !profile.syncProgress) return 0;
    const expected = profile.syncProgress.gamesFoundSoFar;
    const current = profile.games.length;
    return Math.min(8, Math.max(0, expected - current + 2));
  }, [isSyncing, profile.syncProgress, profile.games.length]);

  const handleShareCopied = useCallback(() => {
    setToastMessage("Link copied!");
    setToastVisible(true);
  }, []);

  const handleShareError = useCallback(() => {
    setToastMessage("Couldn't copy link, try again");
    setToastVisible(true);
  }, []);

  const handleRefresh = useCallback(async () => {
    if (onRefresh) {
      onRefresh();
      return;
    }
    setLocalRefreshing(true);
    try {
      const res = await fetch(
        `/api/profile/${encodeURIComponent(profile.robloxUsername)}?refresh=true&nocache=true&_t=${Date.now()}`
      );
      if (res.ok) {
        const data = await res.json();
        setProfile(data);
        setStatsFlash(true);
        setTimeout(() => setStatsFlash(false), 1200);
      }
    } catch {
      // ignore
    } finally {
      setLocalRefreshing(false);
    }
  }, [onRefresh, profile.robloxUsername]);

  const filteredGames = useMemo(
    () =>
      filterAndSortGames(profile.games, {
        sort,
        filter,
        search,
        includeGroupGames,
      }),
    [profile.games, sort, filter, search, includeGroupGames]
  );

  const previewHeaderOffset = "";
  const bannerThumb = useMemo(() => {
    const top = [...profile.games]
      .filter((g) => g.thumbnailUrl && !g.isPrivate)
      .sort((a, b) => b.visits - a.visits)[0];
    return top?.thumbnailUrl ?? null;
  }, [profile.games]);

  return (
    <ProfileThemeWrapper theme={profile.theme} className="relative overflow-x-clip -mt-14 pt-14">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[520px] overflow-hidden" aria-hidden>
        {bannerThumb && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={bannerThumb} alt="" className="absolute inset-0 w-full h-full object-cover scale-110 blur-3xl opacity-40" />
        )}
        <div className="absolute inset-0 blueprint opacity-70" />
        <div
          className="absolute left-1/2 -top-40 w-[1000px] h-[600px] -translate-x-1/2 rounded-full"
          style={{ background: "radial-gradient(closest-side, var(--glow), transparent)" }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[color-mix(in_srgb,var(--bg)_60%,transparent)] to-[var(--bg)]" />
      </div>
      {isPreview && (
        <PreviewHeaderBar
          username={profile.robloxUsername}
          showClaimBanner={showClaimBanner}
          onShareCopied={handleShareCopied}
          onShareError={handleShareError}
        />
      )}

      {isPreview && !showClaimBanner && <ClaimNudge />}

      {profile.apiError && (
        <div className="relative z-10 bg-accent-subtle border-b border-line px-4 py-2.5 text-center text-sm text-content-2">
          Roblox API is taking a nap — showing cached data · Updated{" "}
          {formatRelativeTime(profile.lastUpdated)}
        </div>
      )}

      <MobileStatsStrip
        profile={profile}
        loading={statsLoading}
        syncing={isSyncing && showStats}
        statsFlash={statsFlash}
        stickyTop="top-14"
      />

      <div
        className={`relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-10 lg:py-14 pb-24 ${previewHeaderOffset}`}
      >
        <div className="lg:grid lg:grid-cols-[320px_1fr] lg:gap-10">
          <ProfileSidebar
            profile={profile}
            onShare={handleShareCopied}
            onShareError={handleShareError}
            loading={statsLoading}
            syncing={isSyncing && showStats}
            statsFlash={statsFlash}
            onRefresh={handleRefresh}
            refreshing={isRefreshing}
          />

          {profile.bio && (
            <p className="text-sm text-content-2 mt-6 leading-[1.7] lg:hidden">
              {profile.bio}
            </p>
          )}

          <div className="mt-8 lg:mt-0">
            <div className="flex items-center justify-between mb-4 gap-3">
              <div className="flex items-center gap-2 flex-wrap min-w-0">
                <h2 className="font-display font-semibold text-[28px] tracking-[-0.035em] text-content-1">
                  Games
                </h2>
                <span className="font-mono text-[11.5px] text-content-2 bg-surface-subtle px-2.5 py-1 rounded-full">
                  {filteredGames.length === profile.games.length
                    ? profile.games.length
                    : `${filteredGames.length} of ${profile.games.length}`}
                </span>
              </div>
              <div className="lg:hidden shrink-0">
                <ShareButton
                  onCopied={handleShareCopied}
                  onError={handleShareError}
                />
              </div>
            </div>

            <SyncProgressBar profile={profile} syncing={isSyncing} />

            <GameFilterBar
              sort={sort}
              filter={filter}
              search={search}
              includeGroupGames={includeGroupGames}
              onSortChange={setSort}
              onFilterChange={setFilter}
              onSearchChange={setSearch}
              onIncludeGroupGamesChange={setIncludeGroupGames}
            />

            <GameGrid
              games={filteredGames}
              loading={loading && profile.games.length === 0}
              syncing={isSyncing}
              skeletonCount={skeletonCount}
              newGameIds={newGameIds}
              includeGroupGames={includeGroupGames}
              cardStyle={profile.theme.cardStyle}
              layout={profile.theme.layout}
            />
          </div>
        </div>
      </div>

      <Watermark />
      <footer className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pb-10 text-center text-xs text-content-3">
        <Link href="/privacy" className="hover:text-content-2 transition-colors">
          Privacy
        </Link>
        <span className="mx-2">·</span>
        <Link href="/terms" className="hover:text-content-2 transition-colors">
          Terms
        </Link>
      </footer>
      <ScrollToTop />
      <Toast
        message={toastMessage}
        visible={toastVisible}
        onDismiss={() => setToastVisible(false)}
      />
    </ProfileThemeWrapper>
  );
}
