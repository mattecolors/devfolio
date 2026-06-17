"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import type { PortfolioProfile } from "@/types";
import { ProfileView } from "@/components/profile/ProfileView";
import { ProfileNotFound } from "@/components/profile/ProfileNotFound";
import { ProfileSkeletonLayout } from "@/components/profile/ProfileSkeletonLayout";
import { isFeaturedExample } from "@/lib/featured-examples";

export default function PreviewProfilePage() {
  const params = useParams();
  const username = params.username as string;
  const [profile, setProfile] = useState<PortfolioProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [isClaimed, setIsClaimed] = useState(false);

  useEffect(() => {
    if (!username) return;

    let cancelled = false;

    void (async () => {
      setError("");
      try {
        const [profileRes, claimedRes] = await Promise.all([
          fetch(`/api/profile/${encodeURIComponent(username)}`),
          fetch(`/api/profile/claimed?username=${encodeURIComponent(username)}`),
        ]);

        if (cancelled) return;

        if (!profileRes.ok) {
          const data = await profileRes.json();
          setError(data.error ?? "Failed to load profile");
          setLoading(false);
          return;
        }

        const data = await profileRes.json();
        setProfile(data);

        if (claimedRes.ok) {
          const claimedData = await claimedRes.json();
          setIsClaimed(claimedData.claimed);
        }
      } catch {
        if (!cancelled) setError("Failed to connect. Try again.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [username]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setError("");
    try {
      const [profileRes, claimedRes] = await Promise.all([
        fetch(
          `/api/profile/${encodeURIComponent(username)}?refresh=true&nocache=true&_t=${Date.now()}`
        ),
        fetch(`/api/profile/claimed?username=${encodeURIComponent(username)}`),
      ]);

      if (!profileRes.ok) {
        const data = await profileRes.json();
        setError(data.error ?? "Failed to refresh profile");
        return;
      }

      const data = await profileRes.json();
      setProfile(data);

      if (claimedRes.ok) {
        const claimedData = await claimedRes.json();
        setIsClaimed(claimedData.claimed);
      }
    } catch {
      setError("Failed to connect. Try again.");
    } finally {
      setRefreshing(false);
    }
  };

  if (loading && !profile) {
    return <ProfileSkeletonLayout />;
  }

  if (error || !profile) {
    return <ProfileNotFound username={username} error={error} />;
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
