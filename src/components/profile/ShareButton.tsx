"use client";

import { Button } from "@/components/ui/Button";

interface ShareButtonProps {
  username: string;
  displayName: string;
}

export function ShareButton({ username, displayName }: ShareButtonProps) {
  const url =
    typeof window !== "undefined"
      ? `${window.location.origin}/${username}`
      : `https://devfolio.gg/${username}`;

  const handleShare = async () => {
    const shareData = {
      title: `${displayName} — DevFolio`,
      text: `Check out ${displayName}'s Roblox portfolio on DevFolio`,
      url,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch {
        // User cancelled or share failed
      }
    } else {
      await navigator.clipboard.writeText(url);
    }
  };

  return (
    <Button variant="ghost" size="sm" onClick={handleShare}>
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M4 12v8a2 2 0 002 2h12a2 2 0 002-2v-8" />
        <polyline points="16 6 12 2 8 6" />
        <line x1="12" y1="2" x2="12" y2="15" />
      </svg>
      Share
    </Button>
  );
}
