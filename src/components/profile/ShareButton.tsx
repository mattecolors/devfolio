"use client";

import { useCallback } from "react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { Share2 } from "lucide-react";

interface ShareButtonProps {
  onCopied?: () => void;
  onError?: () => void;
  className?: string;
}

async function copyPageUrl(): Promise<void> {
  const url = window.location.href;

  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(url);
    return;
  }

  const textarea = document.createElement("textarea");
  textarea.value = url;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.left = "-9999px";
  document.body.appendChild(textarea);
  textarea.select();
  const ok = document.execCommand("copy");
  document.body.removeChild(textarea);

  if (!ok) {
    throw new Error("Clipboard unavailable");
  }
}

export function ShareButton({ onCopied, onError, className }: ShareButtonProps) {
  const handleShare = useCallback(async () => {
    try {
      await copyPageUrl();
      onCopied?.();
    } catch (err) {
      console.error("[ShareButton] copy failed:", err);
      onError?.();
    }
  }, [onCopied, onError]);

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={handleShare}
      className={cn("border border-line gap-1.5 hover:bg-surface-subtle", className)}
    >
      <Share2 size={13} />
      Share
    </Button>
  );
}
