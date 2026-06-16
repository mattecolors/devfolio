"use client";

import Image from "next/image";
import { useState } from "react";
import { cn, hashInitialColor } from "@/lib/utils";

interface AvatarRingProps {
  src: string;
  alt: string;
  fallbackLetter: string;
  size?: number;
  className?: string;
}

export function AvatarRing({
  src,
  alt,
  fallbackLetter,
  size = 96,
  className,
}: AvatarRingProps) {
  const [failed, setFailed] = useState(false);
  const ringSize = size + 8;
  const colors = hashInitialColor(fallbackLetter);
  const showImage = src && !failed;

  return (
    <div
      className={cn("relative inline-flex", className)}
      style={{ width: ringSize, height: ringSize }}
    >
      <div
        className="absolute inset-0 rounded-full border-2 border-accent"
        aria-hidden
      />

      <div
        className="absolute rounded-full overflow-hidden bg-surface-subtle"
        style={{ top: 4, left: 4, right: 4, bottom: 4 }}
      >
        {showImage ? (
          <Image
            src={src}
            alt={alt}
            fill
            className="object-cover"
            priority
            onError={() => setFailed(true)}
          />
        ) : (
          <div
            className="w-full h-full flex items-center justify-center font-display font-bold text-2xl"
            style={{ backgroundColor: colors.bg, color: colors.text }}
          >
            {fallbackLetter.toUpperCase()}
          </div>
        )}
      </div>
    </div>
  );
}
