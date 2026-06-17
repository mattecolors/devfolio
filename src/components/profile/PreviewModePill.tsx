"use client";

import Link from "next/link";
import { Eye } from "lucide-react";
import { profilePath } from "@/lib/profile-path";

interface PreviewModePillProps {
  username: string;
  slug?: string;
  inline?: boolean;
}

export function PreviewModePill({
  username,
  slug,
  inline = false,
}: PreviewModePillProps) {
  const pill = (
    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-raised border border-line text-[12px] text-content-3 shadow-card">
      <Eye size={12} strokeWidth={1.75} className="shrink-0 text-info" />
      <span>Preview mode</span>
      <span className="text-content-3/50">·</span>
      <Link
        href={slug ? profilePath(slug) : `/preview/${username}`}
        className="text-content-2 hover:text-content-1 transition-colors"
      >
        Share ↗
      </Link>
    </div>
  );

  if (inline) {
    return pill;
  }

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-40 pointer-events-none">
      <div className="pointer-events-auto">{pill}</div>
    </div>
  );
}
