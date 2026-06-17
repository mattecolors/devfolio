"use client";

import Link from "next/link";
import { Eye } from "lucide-react";

interface PreviewHeaderBarProps {
  username: string;
  showClaimBanner: boolean;
}

export function PreviewHeaderBar({
  username,
  showClaimBanner,
}: PreviewHeaderBarProps) {
  return (
    <header className="w-full border-b border-line bg-surface-raised/95 backdrop-blur-sm">
      <div className="max-w-6xl mx-auto flex items-center justify-between gap-3 px-4 sm:px-6 min-h-10 h-auto py-2">
        <div className="min-w-0 flex-1 text-xs sm:text-sm leading-snug">
          {showClaimBanner ? (
            <p className="text-content-2 truncate sm:whitespace-normal">
              <strong className="text-content-1">@{username}</strong> hasn&apos;t
              been claimed yet.{" "}
              <Link
                href="/login"
                className="text-accent font-medium hover:underline whitespace-nowrap"
              >
                Claim this profile →
              </Link>
            </p>
          ) : (
            <p className="text-content-3 truncate">Previewing @{username}</p>
          )}
        </div>

        <div className="shrink-0 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface border border-line text-[11px] sm:text-[12px] text-content-3">
          <Eye size={12} strokeWidth={1.75} className="shrink-0 text-info" />
          <span className="whitespace-nowrap">Preview</span>
          <span className="text-content-3/50 hidden sm:inline">·</span>
          <Link
            href={`/${username}`}
            className="text-content-2 hover:text-content-1 transition-colors whitespace-nowrap hidden sm:inline"
          >
            Share ↗
          </Link>
        </div>
      </div>
    </header>
  );
}
