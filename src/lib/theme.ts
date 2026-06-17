import type { CSSProperties } from "react";
import type { AccentPreset, LayoutType, ProfileTheme } from "@/types";

export const THEME_PRESETS: Record<
  AccentPreset | "paper",
  { name: string; bgColor: string; accentColor: string; light?: boolean }
> = {
  midnight: { name: "Midnight", bgColor: "#09090b", accentColor: "#34d399" },
  aurora: { name: "Aurora", bgColor: "#0d0d1a", accentColor: "#818cf8" },
  ember: { name: "Ember", bgColor: "#0f0900", accentColor: "#f97316" },
  glacier: { name: "Glacier", bgColor: "#0a0f14", accentColor: "#38bdf8" },
  paper: { name: "Paper", bgColor: "#f8f8fc", accentColor: "#059669", light: true },
  custom: { name: "Custom", bgColor: "#09090b", accentColor: "#34d399" },
};

export interface StoredTheme extends ProfileTheme {
  bgColor?: string;
  preset?: AccentPreset | "paper";
  showConcurrent?: boolean;
  showLikeRatio?: boolean;
  showAccountAge?: boolean;
}

export function themeToCssVars(theme: StoredTheme): CSSProperties {
  const preset = theme.preset ?? theme.accentPreset;
  const presetDef = THEME_PRESETS[preset as keyof typeof THEME_PRESETS];
  const bg = theme.bgColor ?? presetDef?.bgColor ?? "#09090b";
  const accent = theme.accentColor ?? presetDef?.accentColor ?? "#34d399";
  const isLight = preset === "paper" || presetDef?.light;

  return {
    "--profile-bg": bg,
    "--profile-accent": accent,
    "--profile-text": isLight ? "#09090b" : "#fafafa",
    "--profile-text-muted": isLight ? "#52525b" : "#a1a1aa",
    "--profile-card-bg": isLight ? "#ffffff" : "#18181b",
    "--profile-card-border": isLight ? "#e4e4e7" : "#27272a",
    backgroundColor: bg,
    color: isLight ? "#09090b" : "#fafafa",
  } as React.CSSProperties;
}

export function cardStyleClass(style: ProfileTheme["cardStyle"]): string {
  switch (style) {
    case "glass":
      return "bg-white/[0.06] backdrop-blur-md border border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]";
    case "outlined":
      return "bg-transparent border-2 border-[var(--profile-accent)] shadow-none";
    case "elevated":
      return "bg-[color-mix(in_srgb,var(--profile-card-bg)_92%,white_8%)] border-0 shadow-[0_14px_44px_rgba(0,0,0,0.5),0_4px_12px_rgba(0,0,0,0.3)]";
    default:
      return "bg-[var(--profile-card-bg)] border border-[var(--profile-card-border)] shadow-none";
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
