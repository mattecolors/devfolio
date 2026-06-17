"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ProfileSkeletonLayout } from "@/components/profile/ProfileSkeletonLayout";

export function UnclaimedProfileRedirect({ username }: { username: string }) {
  const router = useRouter();

  useEffect(() => {
    router.replace(`/preview/${encodeURIComponent(username)}`);
  }, [username, router]);

  return <ProfileSkeletonLayout />;
}
