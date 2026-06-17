"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import type { PortfolioGame, PortfolioProfile } from "@/types";
import { ProfileView } from "@/components/profile/ProfileView";
import { ProfileNotFound } from "@/components/profile/ProfileNotFound";
import { ProfileSkeletonLayout } from "@/components/profile/ProfileSkeletonLayout";
import { isFeaturedExample } from "@/lib/featured-examples";
import { buildPortfolioStats } from "@/lib/visit-stats";

type ErrorVariant = "not_found" | "error";

function mergePortfolioGames(
  base: PortfolioGame[],
  additions: PortfolioGame[]
): PortfolioGame[] {
  const map = new Map(base.map((g) => [g.universeId, g]));
  for (const game of additions) {
    map.set(game.universeId, game);
  }
  return [...map.values()].sort((a, b) => b.visits - a.visits);
}

function withMergedGames(
  data: PortfolioProfile,
  mergedGames: PortfolioGame[]
): PortfolioProfile {
  return {
    ...data,
    games: mergedGames,
    stats: buildPortfolioStats(mergedGames, data.robloxUsername),
  };
}

async function fetchProfileApi(
  username: string,
  opts?: { quick?: boolean; groupChunk?: number; nocache?: boolean }
) {
  const params = new URLSearchParams();
  if (opts?.quick) params.set("quick", "true");
  if (opts?.groupChunk !== undefined) {
    params.set("groupChunk", String(opts.groupChunk));
  }
  if (opts?.nocache) {
    params.set("nocache", "true");
    params.set("_t", String(Date.now()));
  }
  const qs = params.toString() ? `?${params}` : "";
  const res = await fetch(`/api/profile/${encodeURIComponent(username)}${qs}`);
  const data = await res.json().catch(() => ({}));
  return { res, data };
}

export default function PreviewProfilePage() {
  const params = useParams();
  const username = params.username as string;
  const [profile, setProfile] = useState<PortfolioProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [syncingGroups, setSyncingGroups] = useState(false);
  const [error, setError] = useState("");
  const [errorVariant, setErrorVariant] = useState<ErrorVariant>("not_found");
  const [isClaimed, setIsClaimed] = useState(false);

  const loadClaimed = useCallback(async () => {
    const claimedRes = await fetch(
      `/api/profile/claimed?username=${encodeURIComponent(username)}`
    );
    if (claimedRes.ok) {
      const claimedData = await claimedRes.json();
      setIsClaimed(claimedData.claimed);
    }
  }, [username]);

  const syncGroupChunks = useCallback(
    async (baselineGames: PortfolioGame[], nocache = false) => {
      let chunk = 0;
      let guard = 0;
      const maxChunks = 30;
      let mergedGames = baselineGames;

      while (guard < maxChunks) {
        guard++;
        const { res, data } = await fetchProfileApi(username, {
          groupChunk: chunk,
          nocache: nocache || chunk === 0,
        });

        if (res.status === 404 && data.code === "USER_NOT_FOUND") {
          setProfile(null);
          setErrorVariant("not_found");
          setError(data.error ?? "Roblox user not found");
          return false;
        }

        if (!res.ok) {
          if (chunk > 0) {
            await new Promise((r) => setTimeout(r, 2000));
            continue;
          }
          return false;
        }

        const chunkData = data as PortfolioProfile;

        if (chunkData.chunkGames?.length) {
          mergedGames = mergePortfolioGames(mergedGames, chunkData.chunkGames);
        }

        if (
          chunkData.groupSyncStatus === "complete" &&
          chunkData.games.length > 0
        ) {
          mergedGames = chunkData.games;
        }

        setProfile(withMergedGames(chunkData, mergedGames));

        if (
          chunkData.groupSyncStatus === "complete" ||
          chunkData.groupChunkNext === null ||
          chunkData.groupChunkNext === undefined
        ) {
          return true;
        }

        chunk =
          typeof chunkData.groupChunkNext === "number"
            ? chunkData.groupChunkNext
            : chunk + 1;
      }

      return false;
    },
    [username]
  );

  useEffect(() => {
    if (!username) return;

    let cancelled = false;

    void (async () => {
      setError("");
      try {
        const { res, data } = await fetchProfileApi(username, { quick: true });

        if (cancelled) return;

        if (res.status === 404 && data.code === "USER_NOT_FOUND") {
          setErrorVariant("not_found");
          setError(data.error ?? "Roblox user not found");
          setLoading(false);
          return;
        }

        if (!res.ok) {
          setErrorVariant("error");
          setError(
            data.error ?? "Something went wrong — try again in a moment."
          );
          setLoading(false);
          return;
        }

        setProfile(data as PortfolioProfile);
        setLoading(false);
        setSyncingGroups(true);
        void loadClaimed();

        const soloGames = (data as PortfolioProfile).games;
        const fullOk = await syncGroupChunks(soloGames, false);
        if (!cancelled && !fullOk) {
          setProfile((prev) =>
            prev
              ? {
                  ...prev,
                  groupSyncStatus: "partial",
                  groupSyncNote:
                    "Still syncing some group games… try Refresh stats.",
                }
              : prev
          );
        }
      } catch {
        if (!cancelled) {
          setErrorVariant("error");
          setError("Failed to connect. Try again.");
          setLoading(false);
        }
      } finally {
        if (!cancelled) setSyncingGroups(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [username, syncGroupChunks, loadClaimed]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setSyncingGroups(true);
    setError("");
    try {
      const quick = await fetchProfileApi(username, {
        quick: true,
        nocache: true,
      });
      let soloGames: PortfolioGame[] = [];
      if (quick.res.ok) {
        soloGames = (quick.data as PortfolioProfile).games;
        setProfile(quick.data as PortfolioProfile);
      }
      const fullOk = await syncGroupChunks(soloGames, true);
      if (!fullOk && quick.res.ok) {
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                groupSyncStatus: "partial",
                groupSyncNote:
                  "Still syncing some group games… try again shortly.",
              }
            : prev
        );
      } else if (!fullOk && !quick.res.ok) {
        setErrorVariant("error");
        setError("Something went wrong — try again in a moment.");
      }
      await loadClaimed();
    } catch {
      setErrorVariant("error");
      setError("Failed to connect. Try again.");
    } finally {
      setRefreshing(false);
      setSyncingGroups(false);
    }
  };

  const handleRetry = async () => {
    setRefreshing(true);
    setLoading(true);
    await handleRefresh();
    setLoading(false);
  };

  if (loading && !profile) {
    return <ProfileSkeletonLayout />;
  }

  if (error || !profile) {
    return (
      <ProfileNotFound
        username={username}
        error={error}
        variant={errorVariant}
        onRetry={errorVariant === "error" ? handleRetry : undefined}
        retrying={refreshing}
      />
    );
  }

  const showClaimBanner = !isClaimed && !isFeaturedExample(username);

  return (
    <ProfileView
      key={`${username}-${profile.lastUpdated}-${profile.games.length}-${profile.groupSyncStatus}`}
      profile={profile}
      isPreview
      showClaimBanner={showClaimBanner}
      loading={refreshing || syncingGroups}
      refreshing={refreshing || syncingGroups}
      onRefresh={handleRefresh}
    />
  );
}
