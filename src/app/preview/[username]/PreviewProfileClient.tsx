"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import type { PortfolioGame, PortfolioProfile } from "@/types";
import { ProfileView } from "@/components/profile/ProfileView";
import { ProfileNotFound } from "@/components/profile/ProfileNotFound";
import { ProfileSkeletonLayout } from "@/components/profile/ProfileSkeletonLayout";
import { isFeaturedExample } from "@/lib/featured-examples";
import { buildPortfolioStats } from "@/lib/visit-stats";
import { profilePath } from "@/lib/profile-path";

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

const CHUNK_MAX_RETRIES = 3;

export function PreviewProfileClient() {
  const router = useRouter();
  const params = useParams();
  const username = params.username as string;
  const [resolvingClaim, setResolvingClaim] = useState(true);
  const [profile, setProfile] = useState<PortfolioProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [syncingGroups, setSyncingGroups] = useState(false);
  const [newGameIds, setNewGameIds] = useState<Set<string>>(new Set());
  const [statsBump, setStatsBump] = useState(0);
  const [error, setError] = useState("");
  const [errorVariant, setErrorVariant] = useState<ErrorVariant>("not_found");
  const [isClaimed, setIsClaimed] = useState(false);
  const prevStatsRef = useRef<string>("");

  useEffect(() => {
    if (!username) return;

    let cancelled = false;

    void (async () => {
      try {
        const res = await fetch(
          `/api/profile/claimed?username=${encodeURIComponent(username)}`
        );
        if (!res.ok) return;
        const data = (await res.json()) as { claimed?: boolean; slug?: string };
        if (!cancelled && data.claimed && data.slug) {
          router.replace(profilePath(data.slug));
          return;
        }
      } catch {
        // continue to unclaimed preview
      } finally {
        if (!cancelled) setResolvingClaim(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [username, router]);

  const loadClaimed = useCallback(async () => {
    const claimedRes = await fetch(
      `/api/profile/claimed?username=${encodeURIComponent(username)}`
    );
    if (claimedRes.ok) {
      const claimedData = await claimedRes.json();
      setIsClaimed(claimedData.claimed);
    }
  }, [username]);

  const bumpStatsIfChanged = useCallback((merged: PortfolioProfile) => {
    const key = JSON.stringify(merged.stats);
    if (prevStatsRef.current && key !== prevStatsRef.current) {
      setStatsBump((n) => n + 1);
    }
    prevStatsRef.current = key;
  }, []);

  const syncGroupChunks = useCallback(
    async (baselineGames: PortfolioGame[], nocache = false) => {
      let chunk = 0;
      let guard = 0;
      const maxChunks = 30;
      let mergedGames = baselineGames;
      const chunkRetries = new Map<number, number>();
      const prevIds = new Set(baselineGames.map((g) => g.universeId));

      while (guard < maxChunks) {
        guard++;
        const { res, data } = await fetchProfileApi(username, {
          groupChunk: chunk,
          nocache: nocache && chunk === 0,
        });

        if (res.status === 404 && data.code === "USER_NOT_FOUND") {
          setProfile(null);
          setErrorVariant("not_found");
          setError(data.error ?? "Roblox user not found");
          return false;
        }

        if (!res.ok) {
          const attempts = (chunkRetries.get(chunk) ?? 0) + 1;
          chunkRetries.set(chunk, attempts);
          if (attempts < CHUNK_MAX_RETRIES) {
            await new Promise((r) => setTimeout(r, 2000 * attempts));
            continue;
          }
          console.error(
            `[preview] chunk ${chunk} failed after ${attempts} attempts:`,
            res.status
          );
          return false;
        }

        chunkRetries.delete(chunk);

        const chunkData = data as PortfolioProfile;
        const addedIds = new Set<string>();

        if (chunkData.chunkGames?.length) {
          for (const g of chunkData.chunkGames) {
            if (!prevIds.has(g.universeId)) addedIds.add(g.universeId);
          }
          mergedGames = mergePortfolioGames(mergedGames, chunkData.chunkGames);
        }

        if (
          chunkData.groupSyncStatus === "complete" &&
          chunkData.games.length > 0
        ) {
          mergedGames = chunkData.games;
        }

        for (const g of mergedGames) prevIds.add(g.universeId);
        if (addedIds.size > 0) setNewGameIds(addedIds);

        const mergedProfile = withMergedGames(chunkData, mergedGames);
        bumpStatsIfChanged(mergedProfile);
        setProfile(mergedProfile);

        if (
          chunkData.groupSyncStatus === "complete" ||
          chunkData.groupChunkNext === null ||
          chunkData.groupChunkNext === undefined
        ) {
          setNewGameIds(new Set());
          return true;
        }

        chunk =
          typeof chunkData.groupChunkNext === "number"
            ? chunkData.groupChunkNext
            : chunk + 1;
      }

      return false;
    },
    [username, bumpStatsIfChanged]
  );

  useEffect(() => {
    if (!username || resolvingClaim) return;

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

        const quickProfile = data as PortfolioProfile;
        prevStatsRef.current = JSON.stringify(quickProfile.stats);
        setProfile(quickProfile);
        setLoading(false);
        setSyncingGroups(true);
        void loadClaimed();

        const soloGames = quickProfile.games;
        const fullOk = await syncGroupChunks(soloGames, false);
        if (!cancelled && !fullOk) {
          setProfile((prev) =>
            prev
              ? {
                  ...prev,
                  groupSyncStatus: "partial",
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
        if (!cancelled) {
          setSyncingGroups(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [username, syncGroupChunks, loadClaimed, resolvingClaim]);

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
        prevStatsRef.current = JSON.stringify(
          (quick.data as PortfolioProfile).stats
        );
        setProfile(quick.data as PortfolioProfile);
      }
      const fullOk = await syncGroupChunks(soloGames, true);
      if (!fullOk && quick.res.ok) {
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                groupSyncStatus: "partial",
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

  if (resolvingClaim || (loading && !profile)) {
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
  const isSyncing =
    syncingGroups ||
    profile.groupSyncStatus === "syncing" ||
    profile.groupSyncStatus === "partial";

  return (
    <ProfileView
      profile={profile}
      isPreview
      showClaimBanner={showClaimBanner}
      syncing={isSyncing}
      newGameIds={newGameIds}
      statsBump={statsBump}
      onRefresh={handleRefresh}
      refreshing={refreshing || syncingGroups}
    />
  );
}
