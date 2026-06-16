"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import type { PortfolioProfile } from "@/types";
import { ProfileView } from "@/components/profile/ProfileView";
import { ProfileNotFound } from "@/components/profile/ProfileNotFound";
import { ProfileSkeletonLayout } from "@/components/profile/ProfileSkeletonLayout";

export default function PreviewProfilePage() {
  const params = useParams();
  const username = params.username as string;
  const [profile, setProfile] = useState<PortfolioProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isClaimed, setIsClaimed] = useState(false);

  useEffect(() => {
    async function fetchProfile() {
      setLoading(true);
      setError("");
      try {
        const [profileRes, claimedRes] = await Promise.all([
          fetch(`/api/profile/${encodeURIComponent(username)}`),
          fetch(`/api/profile/claimed?username=${encodeURIComponent(username)}`),
        ]);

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
        setError("Failed to connect. Try again.");
      }
      setLoading(false);
    }

    if (username) fetchProfile();
  }, [username]);

  if (loading) {
    return <ProfileSkeletonLayout />;
  }

  if (error || !profile) {
    return <ProfileNotFound username={username} error={error} />;
  }

  return (
    <ProfileView
      profile={profile}
      isPreview
      showClaimBanner={!isClaimed}
    />
  );
}
