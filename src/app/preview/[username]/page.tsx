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

  useEffect(() => {
    async function fetchProfile() {
      setLoading(true);
      setError("");
      try {
        const res = await fetch(`/api/profile/${encodeURIComponent(username)}`);
        if (!res.ok) {
          const data = await res.json();
          setError(data.error ?? "Failed to load profile");
          setLoading(false);
          return;
        }
        const data = await res.json();
        setProfile(data);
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

  return <ProfileView profile={profile} isPreview />;
}
