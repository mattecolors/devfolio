"use client";

import Link from "next/link";
import { Eye } from "lucide-react";
import { UserMenu } from "@/components/auth/UserMenu";
import { ShareButton } from "@/components/profile/ShareButton";

interface PreviewHeaderBarProps {
  username: string;
  showClaimBanner: boolean;
  onShareCopied?: () => void;
  onShareError?: () => void;
}

export function PreviewHeaderBar({
  username,
  showClaimBanner,
  onShareCopied,
  onShareError,
}: PreviewHeaderBarProps) {
  const handleBackClick = () => {
    window.scrollTo(0, 0);
    setTimeout(() => window.scrollTo(0, 0), 0);
  };

  return (
    <header className="w-full border-b border-line bg-surface-raised/95 backdrop-blur-sm">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 min-h-12 flex flex-wrap items-center gap-x-4 gap-y-2 sm:gap-y-0">
        <Link
          href="/"
          onClick={handleBackClick}
          className="shrink-0 inline-flex items-center h-9 px-3 rounded-lg border border-line bg-surface text-sm text-content-2 hover:text-content-1 transition-colors"
        >
          ← DevFolio
        </Link>

        <div className="w-full sm:w-auto sm:flex-1 sm:min-w-0 flex items-center justify-center order-last sm:order-none">
          {showClaimBanner ? (
            <p className="text-xs sm:text-sm text-content-2 text-center sm:text-left leading-normal">
              <strong className="text-content-1">@{username}</strong> hasn&apos;t
              been claimed yet.{" "}
              <Link
                href="/claim"
                className="text-accent font-medium hover:underline whitespace-nowrap"
              >
                Claim this profile →
              </Link>
            </p>
          ) : (
            <p className="text-xs sm:text-sm text-content-3 text-center sm:text-left">
              Previewing @{username}
            </p>
          )}
        </div>

        <div className="ml-auto shrink-0 flex items-center gap-2 h-9">
          <UserMenu compact />
          <div className="flex items-center gap-1.5 px-2.5 h-9 rounded-full bg-surface border border-line text-[11px] sm:text-xs text-content-3">
            <Eye size={13} strokeWidth={1.75} className="shrink-0 text-info" />
            <span className="whitespace-nowrap leading-none">Preview</span>
          </div>
          <ShareButton
            onCopied={onShareCopied}
            onError={onShareError}
            className="h-9"
          />
        </div>
      </div>
    </header>
  );
}
