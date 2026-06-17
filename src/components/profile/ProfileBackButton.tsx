"use client";

import Link from "next/link";

interface ProfileBackButtonProps {
  hasPreviewHeader?: boolean;
}

export function ProfileBackButton({
  hasPreviewHeader = false,
}: ProfileBackButtonProps) {
  const handleClick = () => {
    window.scrollTo(0, 0);
    setTimeout(() => window.scrollTo(0, 0), 0);
  };

  return (
    <Link
      href="/"
      onClick={handleClick}
      className={`fixed left-4 z-50 px-3 py-1.5 rounded-lg bg-surface-raised/90 border border-line text-sm text-content-2 hover:text-content-1 backdrop-blur-sm transition-colors duration-150 ${
        hasPreviewHeader ? "top-14" : "top-4"
      }`}
    >
      ← DevFolio
    </Link>
  );
}
