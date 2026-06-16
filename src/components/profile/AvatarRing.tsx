"use client";

import { motion } from "framer-motion";
import { RobloxImage } from "@/components/ui/RobloxImage";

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
  const ringSize = size + 8;

  return (
    <div
      className={`relative inline-flex ${className ?? ""}`}
      style={{ width: ringSize, height: ringSize }}
    >
      <motion.div
        className="absolute inset-0 rounded-full border-2 border-accent"
        aria-hidden
        animate={{ scale: [1, 1.02, 1] }}
        transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
      />

      <div
        className="absolute rounded-full overflow-hidden bg-surface-subtle"
        style={{ top: 4, left: 4, right: 4, bottom: 4 }}
      >
        <RobloxImage
          src={src}
          alt={alt}
          fill
          fallbackLetter={fallbackLetter}
          className="object-cover"
          priority
        />
      </div>
    </div>
  );
}
