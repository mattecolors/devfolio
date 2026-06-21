"use client";

import Image from "next/image";
import { useState } from "react";
import { cn, hashInitialColor } from "@/lib/utils";

interface RobloxImageProps {
  src: string;
  alt: string;
  fill?: boolean;
  width?: number;
  height?: number;
  className?: string;
  sizes?: string;
  priority?: boolean;
  fallbackLetter?: string;
  fallbackColor?: string;
  onLoad?: () => void;
}

export function RobloxImage({
  src,
  alt,
  fill,
  width,
  height,
  className,
  sizes,
  priority,
  fallbackLetter = "?",
  fallbackColor,
  onLoad,
}: RobloxImageProps) {
  const [failed, setFailed] = useState(false);
  const letter = (fallbackLetter[0] ?? "?").toUpperCase();
  const colors = fallbackColor
    ? { bg: fallbackColor, text: "#ffffff" }
    : hashInitialColor(letter);

  if (!src || failed) {
    return (
      <div
        className={cn(
          "flex items-center justify-center font-display font-bold select-none",
          fill && "absolute inset-0",
          className
        )}
        style={{ backgroundColor: colors.bg, color: colors.text }}
        aria-label={alt}
      >
        {letter}
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill={fill}
      width={width}
      height={height}
      className={className}
      sizes={sizes}
      priority={priority}
      unoptimized
      onLoad={onLoad}
      onError={() => setFailed(true)}
    />
  );
}
