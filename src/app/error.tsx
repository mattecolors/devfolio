"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const pathname = usePathname();
  const prevPath = useRef(pathname);

  useEffect(() => {
    console.error(error);
  }, [error]);

  useEffect(() => {
    if (prevPath.current !== pathname) {
      prevPath.current = pathname;
      reset();
    }
  }, [pathname, reset]);

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center px-4">
      <div className="text-center max-w-md">
        <p className="text-content-1 font-medium mb-2">Something went wrong</p>
        <p className="text-sm text-content-3 mb-6">
          Try again or return to the homepage.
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
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}
