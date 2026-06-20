"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ProfileNotFound } from "@/components/profile/ProfileNotFound";

export function ProfileLoadError({ username }: { username: string }) {
  const router = useRouter();
  const [retrying, setRetrying] = useState(false);

  const retry = () => {
    setRetrying(true);
    router.refresh();
    window.setTimeout(() => setRetrying(false), 1500);
  };

  return (
    <ProfileNotFound
      username={username}
      variant="error"
      error="The database is busy right now. Please try again in a few seconds."
      onRetry={retry}
      retrying={retrying}
    />
  );
}
