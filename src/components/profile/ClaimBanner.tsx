"use client";

import Link from "next/link";
import { X } from "lucide-react";

interface ClaimBannerProps {
  username: string;
}

export function ClaimBanner({ username }: ClaimBannerProps) {
  return (
    <div className="bg-accent-subtle border-b border-accent/20 px-4 py-2.5 flex items-center justify-center gap-3 text-sm">
      <span className="text-content-2">
        <strong className="text-content-1">@{username}</strong> isn&apos;t
        claimed yet.
      </span>
      <Link
        href="/login"
        className="text-accent font-medium hover:underline whitespace-nowrap"
      >
        Claim this profile →
      </Link>
    </div>
  );
}

export function ClaimBannerDismissible({ username }: ClaimBannerProps) {
  return (
    <div className="relative z-10">
      <ClaimBanner username={username} />
    </div>
  );
}
