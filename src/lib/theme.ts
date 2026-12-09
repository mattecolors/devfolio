import type { CSSProperties } from "react";
import type { AccentPreset, LayoutType, ProfileTheme } from "@/types";

export const THEME_PRESETS: Record<
  AccentPreset | "paper",
  { name: string; bgColor: string; accentColor: string; light?: boolean }
> = {
  midnight: { name: "Midnight", bgColor: "#0b0c10", accentColor: "#335fff" },
  aurora: { name: "Aurora", bgColor: "#0c0a19", accentColor: "#8b7bff" },
  ember: { name: "Ember", bgColor: "#120c09", accentColor: "#ff7a3d" },
  glacier: { name: "Glacier", bgColor: "#07111a", accentColor: "#45c2ff" },
  paper: { name: "Paper", bgColor: "#f6f6f3", accentColor: "#335fff", light: true },
  custom: { name: "Custom", bgColor: "#0b0c10", accentColor: "#335fff" },
};

export interface StoredTheme extends ProfileTheme {
  bgColor?: string;
  preset?: AccentPreset | "paper";
  showConcurrent?: boolean;
  showLikeRatio?: boolean;
  showAccountAge?: boolean;
}

/** Perceived lightness of a hex color, 0..1. */
function luminance(hex: string): number {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h.slice(0, 6);
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return 0;
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

const mix = (a: string, b: string, pct: number) => `color-mix(in srgb, ${a} ${pct}%, ${b})`;

/**
 * Turns a profile theme into CSS variables. Besides the --profile-* vars it
 * re-points the app's design tokens (--bg, --text-1, --accent, ...) so every
 * component inside a profile picks up the profile's palette automatically.
 */
export function themeToCssVars(theme: StoredTheme): CSSProperties {
  const preset = theme.preset ?? theme.accentPreset;
  const presetDef = THEME_PRESETS[preset as keyof typeof THEME_PRESETS];
  const bg = theme.bgColor || presetDef?.bgColor || "#0b0c10";
  const accent = theme.accentColor || presetDef?.accentColor || "#335fff";
  const isLight = preset === "paper" || presetDef?.light || luminance(bg) > 0.6;

  const ink = isLight ? "#0b0c10" : "#f4f5f8";
  const card = isLight ? "#ffffff" : mix(bg, "#ffffff", 94);
  const subtle = isLight ? mix(bg, "#000000", 96) : mix(bg, "#ffffff", 89);
  const border = isLight ? mix(bg, "#000000", 88) : mix(mix(bg, accent, 88), "#ffffff", 86);

  return {
    "--profile-bg": bg,
    "--profile-accent": accent,
    "--profile-text": ink,
    "--profile-text-muted": mix(ink, bg, 62),
    "--profile-card-bg": card,
    "--profile-card-border": border,
    "--bg": bg,
    "--bg-raised": card,
    "--bg-subtle": subtle,
    "--border": border,
    "--border-subtle": mix(ink, "transparent", 6),
    "--text-1": ink,
    "--text-2": mix(ink, bg, 68),
    "--text-3": mix(ink, bg, 44),
    "--accent": accent,
    "--accent-hover": mix(accent, isLight ? "#000000" : "#ffffff", 86),
    "--accent-subtle": mix(accent, "transparent", isLight ? 10 : 16),
    "--accent-text": luminance(accent) > 0.7 ? "#0b0c10" : "#ffffff",
    "--glow": mix(accent, "transparent", isLight ? 22 : 34),
    "--grid-line": mix(ink, "transparent", isLight ? 5 : 4),
    "--info": accent,
    "--info-subtle": mix(accent, "transparent", 12),
    backgroundColor: bg,
    color: ink,
  } as React.CSSProperties;
}

export function cardStyleClass(style: ProfileTheme["cardStyle"]): string {
  switch (style) {
    case "glass":
      return "bg-[color-mix(in_srgb,var(--bg-raised)_55%,transparent)] backdrop-blur-xl border border-[color-mix(in_srgb,var(--text-1)_12%,transparent)] shadow-[inset_0_1px_0_color-mix(in_srgb,var(--text-1)_10%,transparent)]";
    case "outlined":
      return "bg-transparent border border-[color-mix(in_srgb,var(--accent)_55%,transparent)] shadow-none";
    case "elevated":
      return "bg-[var(--bg-raised)] border border-[var(--border)] shadow-[0_24px_60px_-24px_rgba(0,0,0,0.55),0_2px_8px_rgba(0,0,0,0.18)]";
    default:
      return "bg-[var(--bg-raised)] border border-[var(--border)] shadow-none";
  }
}

export function layoutGridClass(layout: LayoutType): string {
  switch (layout) {
    case "bento":
      return "grid grid-cols-1 sm:grid-cols-3 gap-4 auto-rows-fr";
    case "magazine":
      return "flex flex-col gap-4";
    case "minimal":
      return "flex flex-col gap-2";
    default:
      return "grid grid-cols-1 sm:grid-cols-2 gap-4 auto-rows-fr";
  }
}

export function layoutItemClass(layout: LayoutType, index: number): string {
  if (layout !== "bento") return "";
  if (index === 0) return "sm:col-span-2 sm:row-span-2";
  if (index === 3) return "sm:col-span-2";
  return "";
}
