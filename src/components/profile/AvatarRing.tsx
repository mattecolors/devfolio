"use client";

import { motion } from "framer-motion";
import { RobloxImage } from "@/components/ui/RobloxImage";

interface AvatarRingProps {
  src: string;
  alt: string;
  fallbackLetter: string;
  size?: number;
  className?: string;
  href?: string;
}

export function AvatarRing({
  src,
  alt,
  fallbackLetter,
  size = 96,
  className,
  href,
}: AvatarRingProps) {
  const ringSize = size + 8;

  const content = (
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
          sizes={`${size}px`}
        />
      </div>
    </div>
  );

  if (!href) return content;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex rounded-full transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      title="View Roblox profile"
    >
      {content}
    </a>
  );
}
