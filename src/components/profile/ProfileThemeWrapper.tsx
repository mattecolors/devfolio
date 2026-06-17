"use client";

import type { ReactNode } from "react";
import type { ProfileTheme } from "@/types";
import { themeToCssVars, type StoredTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

interface ProfileThemeWrapperProps {
  theme: ProfileTheme;
  children: ReactNode;
  className?: string;
}

export function ProfileThemeWrapper({
  theme,
  children,
  className,
}: ProfileThemeWrapperProps) {
  const vars = themeToCssVars(theme as StoredTheme);

  return (
    <div
      data-profile-theme=""
      data-font-pair={theme.fontPair}
      style={vars}
      className={cn("min-h-screen", className)}
    >
      {children}
    </div>
  );
}
