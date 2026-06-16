"use client";

import Link from "next/link";
import { Eye } from "lucide-react";

interface PreviewModePillProps {
  username: string;
}

export function PreviewModePill({ username }: PreviewModePillProps) {
  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 pointer-events-none">
      <div className="pointer-events-auto flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-raised border border-line text-[12px] text-content-3 shadow-card">
        <Eye size={12} strokeWidth={1.75} className="shrink-0" />
        <span>Preview mode</span>
        <span className="text-content-3/50">·</span>
        <Link
          href={`/${username}`}
          className="text-content-2 hover:text-content-1 transition-colors"
        >
          Share ↗
        </Link>
      </div>
    </div>
  );
}
