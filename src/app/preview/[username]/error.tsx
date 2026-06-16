"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function PreviewError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center px-4">
      <div className="text-center max-w-md">
        <p className="text-content-1 font-medium mb-2">
          Couldn&apos;t load this profile
        </p>
        <p className="text-sm text-content-3 mb-6">
          The profile may not exist or the Roblox API is unavailable.
        </p>
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center justify-center h-10 px-5 rounded-lg border border-line text-sm text-content-1"
          >
            Try again
          </button>
          <Link
            href="/"
            className="inline-flex items-center justify-center h-10 px-5 rounded-lg bg-accent text-accent-text text-sm font-medium"
          >
            ← DevFolio
          </Link>
        </div>
      </div>
    </div>
  );
}
