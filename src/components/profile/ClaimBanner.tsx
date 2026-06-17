"use client";

import Link from "next/link";

interface ClaimBannerProps {
  username: string;
}

export function ClaimBanner({ username }: ClaimBannerProps) {
  return (
    <div className="w-full bg-accent-subtle border-b border-accent/20 px-4 py-2.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-sm text-center">
      <span className="text-content-2">
        <strong className="text-content-1">@{username}</strong> hasn&apos;t
        been claimed yet.
      </span>
      <Link
        href="/claim"
        className="text-accent font-medium hover:underline whitespace-nowrap"
      >
        Claim this profile →
      </Link>
    </div>
  );
}
