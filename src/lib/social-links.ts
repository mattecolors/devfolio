import type { SocialConnection, SocialPlatformId } from "@/types";

export interface SocialPlatformConfig {
  id: SocialPlatformId;
  label: string;
  description: string;
  oauthEnvKey?: "GITHUB" | "DISCORD";
  manualPlaceholder: string;
  manualHint: string;
}

export const SOCIAL_PLATFORMS: SocialPlatformConfig[] = [
  {
    id: "github",
    label: "GitHub",
    description: "Connect via GitHub OAuth to verify ownership.",
    oauthEnvKey: "GITHUB",
    manualPlaceholder: "https://github.com/yourname",
    manualHint: "Paste your GitHub profile URL, or use Connect when OAuth is configured.",
  },
  {
    id: "discord",
    label: "Discord",
    description: "Connect via Discord OAuth to verify your account.",
    oauthEnvKey: "DISCORD",
    manualPlaceholder: "yourname or discord.gg/invite",
    manualHint: "Paste your Discord username, or use Connect when OAuth is configured.",
  },
  {
    id: "twitter",
    label: "X",
    description: "Link your X profile (URL only — X OAuth is not available on free tiers).",
    manualPlaceholder: "https://x.com/yourname",
    manualHint: "Paste your public X profile URL.",
  },
  {
    id: "youtube",
    label: "YouTube",
    description: "Link your YouTube channel.",
    manualPlaceholder: "https://youtube.com/@channel",
    manualHint: "Paste your channel or @handle URL.",
  },
  {
    id: "website",
    label: "Website",
    description: "Link a personal site or portfolio.",
    manualPlaceholder: "https://yoursite.com",
    manualHint: "Must start with https://",
  },
];

export function isOAuthConfigured(platform: SocialPlatformConfig): boolean {
  if (platform.oauthEnvKey === "GITHUB") {
    return Boolean(
      process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET
    );
  }
  if (platform.oauthEnvKey === "DISCORD") {
    return Boolean(
      process.env.DISCORD_CLIENT_ID && process.env.DISCORD_CLIENT_SECRET
    );
  }
  return false;
}

/** @deprecated legacy string entries */
export function normalizeSocialConnection(
  value: string | SocialConnection | undefined | null
): SocialConnection | null {
  if (!value) return null;
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return null;
    return { url: trimmed, verified: false };
  }
  if (!value.url?.trim()) return null;
  return {
    url: value.url.trim(),
    username: value.username?.trim() || undefined,
    verified: Boolean(value.verified),
  };
}

export function normalizeSocialLinks(
  raw: Record<string, unknown> | null | undefined
): Partial<Record<SocialPlatformId, SocialConnection>> {
  if (!raw || typeof raw !== "object") return {};
  const out: Partial<Record<SocialPlatformId, SocialConnection>> = {};
  for (const platform of SOCIAL_PLATFORMS) {
    const conn = normalizeSocialConnection(
      raw[platform.id] as string | SocialConnection | undefined
    );
    if (conn) out[platform.id] = conn;
  }
  return out;
}

export function validateManualSocialLink(
  platform: SocialPlatformId,
  input: string
): { ok: true; connection: SocialConnection } | { ok: false; error: string } {
  const trimmed = input.trim();
  if (!trimmed) {
    return { ok: false, error: "Enter a value or cancel." };
  }

  switch (platform) {
    case "github": {
      const match = trimmed.match(
        /^(?:https?:\/\/)?(?:www\.)?github\.com\/([a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?)\/?$/i
      );
      const username = match?.[1] ?? ( /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/.test(trimmed) ? trimmed : null);
      if (!username) {
        return { ok: false, error: "Use a github.com/username URL or username only." };
      }
      return {
        ok: true,
        connection: {
          url: `https://github.com/${username}`,
          username,
          verified: false,
        },
      };
    }
    case "discord": {
      if (/^https?:\/\//i.test(trimmed)) {
        try {
          const url = new URL(trimmed);
          if (
            url.hostname === "discord.gg" ||
            url.hostname === "www.discord.gg" ||
            url.hostname === "discord.com"
          ) {
            return {
              ok: true,
              connection: { url: url.toString(), verified: false },
            };
          }
        } catch {
          return { ok: false, error: "Invalid Discord URL." };
        }
        return { ok: false, error: "Use a discord.com or discord.gg link." };
      }
      if (!/^[a-z0-9._]{2,32}$/i.test(trimmed)) {
        return {
          ok: false,
          error: "Use a Discord username (2–32 chars) or invite/profile URL.",
        };
      }
      return {
        ok: true,
        connection: {
          url: "",
          username: trimmed,
          verified: false,
        },
      };
    }
    case "twitter": {
      const match = trimmed.match(
        /^(?:https?:\/\/)?(?:www\.)?(?:x\.com|twitter\.com)\/([a-zA-Z0-9_]{1,15})\/?$/i
      );
      const username = match?.[1] ?? null;
      if (!username) {
        return { ok: false, error: "Use an x.com/username or twitter.com/username URL." };
      }
      return {
        ok: true,
        connection: {
          url: `https://x.com/${username}`,
          username,
          verified: false,
        },
      };
    }
    case "youtube": {
      let url = trimmed;
      if (!/^https?:\/\//i.test(url)) {
        if (url.startsWith("@")) {
          url = `https://youtube.com/${url}`;
        } else {
          return { ok: false, error: "Paste a full youtube.com URL or @handle." };
        }
      }
      try {
        const parsed = new URL(url);
        if (!parsed.hostname.includes("youtube.com") && !parsed.hostname.includes("youtu.be")) {
          return { ok: false, error: "Must be a YouTube URL." };
        }
        return {
          ok: true,
          connection: { url: parsed.toString(), verified: false },
        };
      } catch {
        return { ok: false, error: "Invalid YouTube URL." };
      }
    }
    case "website": {
      let url = trimmed;
      if (!/^https?:\/\//i.test(url)) {
        url = `https://${url}`;
      }
      try {
        const parsed = new URL(url);
        if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
          return { ok: false, error: "Invalid website URL." };
        }
        return {
          ok: true,
          connection: { url: parsed.toString(), verified: false },
        };
      } catch {
        return { ok: false, error: "Invalid website URL." };
      }
    }
    default:
      return { ok: false, error: "Unknown platform." };
  }
}

export function socialHref(conn: SocialConnection, platform: SocialPlatformId): string | null {
  if (!conn.url?.trim()) return null;
  if (platform === "discord" && conn.username && !conn.url.includes("discord.com/users/")) {
    return null;
  }
  return conn.url;
}

export function socialDisplayLabel(
  conn: SocialConnection,
  platform: SocialPlatformId
): string {
  if (conn.username) return conn.username;
  try {
    const url = new URL(conn.url);
    const parts = url.pathname.split("/").filter(Boolean);
    return parts[parts.length - 1] ?? conn.url;
  } catch {
    return conn.url;
  }
}
