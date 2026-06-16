"use client";

import { useMemo, useState, useCallback } from "react";
import type { PortfolioProfile } from "@/types";
import { ProfileSidebar } from "@/components/profile/ProfileSidebar";
import { GameGrid } from "@/components/profile/GameGrid";
import { GameFilterBar } from "@/components/profile/GameFilterBar";
import { MobileStatsStrip } from "@/components/profile/MobileStatsStrip";
import { PreviewModePill } from "@/components/profile/PreviewModePill";
import { ClaimNudge } from "@/components/profile/ClaimNudge";
import { ClaimBanner } from "@/components/profile/ClaimBanner";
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
}

export function ProfileView({
  profile,
  loading,
  isPreview = false,
  showClaimBanner = false,
}: ProfileViewProps) {
  const [sort, setSort] = useState<SortOption>("visits-desc");
  const [filter, setFilter] = useState<FilterOption>("all");
  const [search, setSearch] = useState("");
  const [includeGroupGames, setIncludeGroupGames] = useState(
    profile.theme.includeGroupGames
  );
  const [toastVisible, setToastVisible] = useState(false);

  const handleShareCopied = useCallback(() => setToastVisible(true), []);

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

  return (
    <ProfileThemeWrapper theme={profile.theme} className="noise-texture">
      <ProfileBackButton />

      {isPreview && <PreviewModePill username={profile.robloxUsername} />}
      {isPreview && showClaimBanner && (
        <ClaimBanner username={profile.robloxUsername} />
      )}
      {isPreview && <ClaimNudge />}

      {profile.apiError && (
        <div className="relative z-10 bg-amber-500/10 border-b border-amber-500/20 px-4 py-2.5 text-center text-sm text-content-2">
          Roblox API is taking a nap — showing cached data · Updated{" "}
          {formatRelativeTime(profile.lastUpdated)}
        </div>
      )}

      <MobileStatsStrip profile={profile} />

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-10 lg:py-14 pb-24 pt-16">
        <div className="lg:grid lg:grid-cols-[280px_1fr] lg:gap-12">
          <ProfileSidebar profile={profile} onShare={handleShareCopied} />

          {profile.bio && (
            <p className="text-sm text-content-2 mt-6 leading-[1.7] lg:hidden">
              {profile.bio}
            </p>
          )}

          <div className="mt-8 lg:mt-0">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-display font-bold text-xl text-content-1">
                  Games
                </h2>
                <span className="font-mono text-xs text-content-2 bg-surface-subtle px-2 py-1 rounded-full border border-line">
                  {filteredGames.length} visible / {profile.games.length} total
                </span>
              </div>
              <div className="lg:hidden">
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
              loading={loading}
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
