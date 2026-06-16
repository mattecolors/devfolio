"use client";

import { Button } from "@/components/ui/Button";

interface ShareButtonProps {
  username: string;
  displayName: string;
  onCopied?: () => void;
}

export function ShareButton({ username, onCopied }: ShareButtonProps) {
  const url =
    typeof window !== "undefined"
      ? `${window.location.origin}/${username}`
      : `https://devfolio.gg/${username}`;

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(url);
      onCopied?.();
    } catch {
      // clipboard failed
    }
  };

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={handleShare}
      className="border border-line"
    >
      Share
    </Button>
  );
}
