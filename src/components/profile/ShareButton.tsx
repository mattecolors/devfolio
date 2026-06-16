"use client";

import { Button } from "@/components/ui/Button";

interface ShareButtonProps {
  onCopied?: () => void;
}

export function ShareButton({ onCopied }: ShareButtonProps) {
  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      onCopied?.();
    } catch {
      // clipboard unavailable
    }
  };

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={handleShare}
      className="border border-line"
    >
      Share
    </Button>
  );
}
