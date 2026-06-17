"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import type { PortfolioProfile } from "@/types";
import { ProfileView } from "@/components/profile/ProfileView";
import { ProfileNotFound } from "@/components/profile/ProfileNotFound";
import { ProfileSkeletonLayout } from "@/components/profile/ProfileSkeletonLayout";
import { isFeaturedExample } from "@/lib/featured-examples";

type ErrorVariant = "not_found" | "error";

async function fetchProfileApi(username: string, opts?: { quick?: boolean; nocache?: boolean }) {
  const params = new URLSearchParams();
  if (opts?.quick) params.set("quick", "true");
  if (opts?.nocache) {
    params.set("refresh", "true");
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

  const loadFullProfile = useCallback(
    async (nocache = false) => {
      const { res, data } = await fetchProfileApi(username, { nocache });

      if (res.status === 404 && data.code === "USER_NOT_FOUND") {
        setProfile(null);
        setErrorVariant("not_found");
        setError(data.error ?? "Roblox user not found");
        return false;
      }

      if (!res.ok) {
        return false;
      }

      setProfile(data as PortfolioProfile);
      setSyncingGroups(false);
      return true;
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

        const fullOk = await loadFullProfile(false);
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
  }, [username, loadFullProfile, loadClaimed]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setSyncingGroups(true);
    setError("");
    try {
      const quick = await fetchProfileApi(username, { quick: true, nocache: true });
      if (quick.res.ok) {
        setProfile(quick.data as PortfolioProfile);
      }
      const fullOk = await loadFullProfile(true);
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
      key={`${username}-${profile.lastUpdated}-${profile.games.length}`}
      profile={profile}
      isPreview
      showClaimBanner={showClaimBanner}
      loading={refreshing || syncingGroups}
      refreshing={refreshing || syncingGroups}
      onRefresh={handleRefresh}
    />
  );
}
