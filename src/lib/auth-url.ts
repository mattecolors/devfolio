import { getAppUrl } from "@/lib/app-url";

function stripTrailingSlash(url: string): string {
  return url.replace(/\/$/, "");
}

function stripAuthPath(url: string): string {
  return stripTrailingSlash(url).replace(/\/api\/auth$/, "");
}

/** Canonical origin for Auth.js (no trailing slash, no /api/auth path). */
export function getAuthUrl(): string {
  if (process.env.AUTH_URL) {
    return stripAuthPath(process.env.AUTH_URL);
  }
  if (process.env.NEXTAUTH_URL) {
    return stripAuthPath(process.env.NEXTAUTH_URL);
  }

  // Preview deployments need their own origin for OAuth state/cookies.
  if (process.env.VERCEL_ENV === "preview" && process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }

  return stripTrailingSlash(getAppUrl());
}

export function logAuthEnvStatus(): void {
  const missing: string[] = [];
  if (!process.env.AUTH_SECRET) missing.push("AUTH_SECRET");
  if (!process.env.ROBLOX_CLIENT_ID) missing.push("ROBLOX_CLIENT_ID");
  if (!process.env.ROBLOX_CLIENT_SECRET) missing.push("ROBLOX_CLIENT_SECRET");
  if (!process.env.DATABASE_URL) missing.push("DATABASE_URL");

  if (missing.length > 0) {
    console.error(
      `[auth] missing required env for ${process.env.VERCEL_ENV ?? process.env.NODE_ENV}: ${missing.join(", ")}`
    );
  }
}
