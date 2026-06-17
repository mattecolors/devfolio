export const PROFILE_ROUTE_PREFIX = "/users";

export const RESERVED_PROFILE_SLUGS = new Set([
  "preview",
  "explore",
  "dashboard",
  "onboard",
  "api",
  "admin",
  "settings",
  "login",
  "auth",
  "claim",
  "privacy",
  "terms",
  "users",
]);

export function isReservedProfileSlug(slug: string): boolean {
  return RESERVED_PROFILE_SLUGS.has(slug.toLowerCase());
}

export function profilePath(slug: string): string {
  return `${PROFILE_ROUTE_PREFIX}/${slug}`;
}

export function profilePublicUrl(slug: string, appUrl: string): string {
  return `${appUrl.replace(/\/$/, "")}${profilePath(slug)}`;
}

export function robloxProfileUrl(robloxId: string): string {
  return `https://www.roblox.com/users/${robloxId}/profile`;
}
