"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import type { PortfolioProfile } from "@/types";
import { ProfileView } from "@/components/profile/ProfileView";
import { ProfileNotFound } from "@/components/profile/ProfileNotFound";
import { ProfileSkeletonLayout } from "@/components/profile/ProfileSkeletonLayout";
import { isFeaturedExample } from "@/lib/featured-examples";

type ErrorVariant = "not_found" | "error";

async function fetchProfile(username: string, nocache = false) {
  const qs = nocache
    ? `?refresh=true&nocache=true&_t=${Date.now()}`
    : "";
  const res = await fetch(
    `/api/profile/${encodeURIComponent(username)}${qs}`
  );
  const data = await res.json().catch(() => ({}));
  return { res, data };
}

export default function PreviewProfilePage() {
  const params = useParams();
  const username = params.username as string;
  const [profile, setProfile] = useState<PortfolioProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [errorVariant, setErrorVariant] = useState<ErrorVariant>("not_found");
  const [isClaimed, setIsClaimed] = useState(false);

  const loadProfile = useCallback(
    async (nocache = false) => {
      setError("");
      const { res, data } = await fetchProfile(username, nocache);

      if (res.status === 404 && data.code === "USER_NOT_FOUND") {
        setProfile(null);
        setErrorVariant("not_found");
        setError(data.error ?? "Roblox user not found");
        return false;
      }

      if (!res.ok) {
        setProfile(null);
        setErrorVariant("error");
        setError(
          data.error ?? "Something went wrong — try again in a moment."
        );
        return false;
      }

      setProfile(data as PortfolioProfile);

      const claimedRes = await fetch(
        `/api/profile/claimed?username=${encodeURIComponent(username)}`
      );
      if (claimedRes.ok) {
        const claimedData = await claimedRes.json();
        setIsClaimed(claimedData.claimed);
      }

      return true;
    },
    [username]
  );

  useEffect(() => {
    if (!username) return;

    let cancelled = false;

    void (async () => {
      try {
        await loadProfile(false);
      } catch {
        if (!cancelled) {
          setErrorVariant("error");
          setError("Failed to connect. Try again.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [username, loadProfile]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await loadProfile(true);
    } catch {
      setErrorVariant("error");
      setError("Failed to connect. Try again.");
    } finally {
      setRefreshing(false);
    }
  };

  const handleRetry = async () => {
    setRefreshing(true);
    setLoading(true);
    try {
      await loadProfile(true);
    } catch {
      setErrorVariant("error");
      setError("Failed to connect. Try again.");
    } finally {
      setRefreshing(false);
      setLoading(false);
    }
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
      key={`${username}-${profile.lastUpdated}`}
      profile={profile}
      isPreview
      showClaimBanner={showClaimBanner}
      loading={refreshing}
      refreshing={refreshing}
      onRefresh={handleRefresh}
    />
  );
}
