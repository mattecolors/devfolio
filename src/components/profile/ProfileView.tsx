"use client";

import { useMemo, useState, useCallback } from "react";
import type { PortfolioProfile } from "@/types";
import { ProfileSidebar } from "@/components/profile/ProfileSidebar";
import { GameGrid } from "@/components/profile/GameGrid";
import { GameFilterBar } from "@/components/profile/GameFilterBar";
import { MobileStatsStrip } from "@/components/profile/MobileStatsStrip";
import { PreviewHeaderBar } from "@/components/profile/PreviewHeaderBar";
import { ClaimNudge } from "@/components/profile/ClaimNudge";
import { ProfileThemeWrapper } from "@/components/profile/ProfileThemeWrapper";
import { ProfileBackButton } from "@/components/profile/ProfileBackButton";
import { Watermark } from "@/components/profile/Watermark";
import { ShareButton } from "@/components/profile/ShareButton";
import { Toast } from "@/components/ui/Toast";
import { ScrollToTop } from "@/components/ui/ScrollToTop";
import {
  filterAndSortGames,
  type FilterOption,
  type SortOption,
} from "@/lib/game-filters";
import { formatRelativeTime } from "@/lib/utils";

interface ProfileViewProps {
  profile: PortfolioProfile;
  loading?: boolean;
  isPreview?: boolean;
  showClaimBanner?: boolean;
  onRefresh?: () => void;
  refreshing?: boolean;
}

export function ProfileView({
  profile: initialProfile,
  loading,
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
  const [statsFlash, setStatsFlash] = useState(false);
  const [localRefreshing, setLocalRefreshing] = useState(false);

  const isRefreshing = refreshing || localRefreshing;

  const showGroupSyncBanner =
    initialProfile.groupSyncStatus === "syncing" ||
    initialProfile.groupSyncStatus === "partial";

  const handleShareCopied = useCallback(() => setToastVisible(true), []);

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

  return (
    <ProfileThemeWrapper theme={profile.theme} className="noise-texture">
      {isPreview && (
        <PreviewHeaderBar
          username={profile.robloxUsername}
          showClaimBanner={showClaimBanner}
        />
      )}

      <ProfileBackButton hasPreviewHeader={isPreview} />

      {isPreview && <ClaimNudge />}

      {profile.apiError && (
        <div className="relative z-10 bg-amber-500/10 border-b border-amber-500/20 px-4 py-2.5 text-center text-sm text-content-2">
          Roblox API is taking a nap — showing cached data · Updated{" "}
          {formatRelativeTime(profile.lastUpdated)}
        </div>
      )}

      {showGroupSyncBanner && (
        <div className="relative z-10 bg-info/10 border-b border-info/20 px-4 py-2.5 text-center text-sm text-content-2">
          {initialProfile.groupSyncNote ??
            "Syncing group games… (this can take up to 15 seconds for accounts with many groups)"}
        </div>
      )}

      <MobileStatsStrip
        profile={profile}
        loading={loading || isRefreshing}
        statsFlash={statsFlash}
        stickyTop={isPreview ? "top-0" : "top-14"}
      />

      <div
        className={`relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-10 lg:py-14 pb-24 ${previewHeaderOffset}`}
      >
        <div className="lg:grid lg:grid-cols-[280px_1fr] lg:gap-12">
          <ProfileSidebar
            profile={profile}
            onShare={handleShareCopied}
            loading={loading || isRefreshing}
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
                <h2 className="font-display font-bold text-xl text-content-1">
                  Games
                </h2>
                {(loading || isRefreshing) && (
                  <span className="text-xs text-info animate-pulse">
                    Fetching games
                    <span className="inline-flex w-4 justify-start">
                      <span className="animate-bounce [animation-delay:0ms]">
                        .
                      </span>
                      <span className="animate-bounce [animation-delay:150ms]">
                        .
                      </span>
                      <span className="animate-bounce [animation-delay:300ms]">
                        .
                      </span>
                    </span>
                  </span>
                )}
                <span className="font-mono text-xs text-content-2 bg-surface-subtle px-2 py-1 rounded-full border border-line">
                  {filteredGames.length} visible / {profile.games.length} total
                </span>
              </div>
              <div className="lg:hidden shrink-0">
                <ShareButton onCopied={handleShareCopied} />
              </div>
            </div>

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
              loading={loading || isRefreshing}
              includeGroupGames={includeGroupGames}
              cardStyle={profile.theme.cardStyle}
            />
          </div>
        </div>
      </div>

      <Watermark />
      <ScrollToTop />
      <Toast
        message="Link copied!"
        visible={toastVisible}
        onDismiss={() => setToastVisible(false)}
      />
    </ProfileThemeWrapper>
  );
}
