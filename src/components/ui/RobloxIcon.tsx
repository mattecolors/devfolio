/* eslint-disable @next/next/no-img-element */
import { cn } from "@/lib/utils";

/** Roblox's mark from the Simple Icons set, tinted via the URL. */
export function RobloxIcon({ color = "ffffff", className }: { color?: string; className?: string }) {
  return (
    <img
      src={`https://cdn.simpleicons.org/roblox/${color}`}
      alt=""
      aria-hidden
      width={16}
      height={16}
      className={cn("w-4 h-4 shrink-0", className)}
    />
  );
}
