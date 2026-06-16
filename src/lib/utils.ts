import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

function trimTrailingZero(value: string): string {
  return value.replace(/\.0([KMB])$/, "$1");
}

export function formatNumber(num: number): string {
  if (num >= 1_000_000_000) {
    return trimTrailingZero(`${(num / 1_000_000_000).toFixed(1)}B`);
  }
  if (num >= 1_000_000) {
    return trimTrailingZero(`${(num / 1_000_000).toFixed(1)}M`);
  }
  if (num >= 1_000) {
    return trimTrailingZero(`${(num / 1_000).toFixed(1)}K`);
  }
  return num.toLocaleString();
}

export function getMemberSinceYear(created: string): number {
  return new Date(created).getFullYear();
}

export function formatGameYear(created?: string): string | null {
  if (!created) return null;
  const year = new Date(created).getFullYear();
  if (isNaN(year)) return null;
  return `Created ${year}`;
}

export function formatRelativeTime(date: string | Date): string {
  const now = new Date();
  const then = new Date(date);
  const diffMs = now.getTime() - then.getTime();
  const diffMin = Math.floor(diffMs / 60_000);

  if (diffMin < 1) return "just now";
  if (diffMin < 60) return `${diffMin} min ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}

export function getAccountAge(created: string): string {
  const createdDate = new Date(created);
  const now = new Date();
  const years = now.getFullYear() - createdDate.getFullYear();
  const months = now.getMonth() - createdDate.getMonth();
  const totalMonths = years * 12 + months;

  if (totalMonths < 1) return "New account";
  if (totalMonths < 12) return `${totalMonths}mo on Roblox`;
  const y = Math.floor(totalMonths / 12);
  const m = totalMonths % 12;
  if (m === 0) return `${y}y on Roblox`;
  return `${y}y ${m}mo on Roblox`;
}

export function getLikeRatio(likes: number, dislikes: number): number {
  const total = likes + dislikes;
  if (total === 0) return 0;
  return Math.round((likes / total) * 100);
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

const AVATAR_HUES = [210, 260, 320, 30, 160, 45, 280, 190];

export function hashInitialColor(letter: string): { bg: string; text: string } {
  const code = letter.toUpperCase().charCodeAt(0) || 65;
  const hue = AVATAR_HUES[code % AVATAR_HUES.length];
  return {
    bg: `hsl(${hue}, 28%, 22%)`,
    text: `hsl(${hue}, 45%, 78%)`,
  };
}
