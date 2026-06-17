import { cookies } from "next/headers";
import type { Prisma } from "@prisma/client";
import { getAppUrl } from "@/lib/app-url";
import type { SocialPlatformId } from "@/types";

const COOKIE_NAME = "devfolio_social_connect";
const COOKIE_MAX_AGE = 600;

type OAuthPlatform = "github" | "discord";

interface ConnectCookie {
  platform: OAuthPlatform;
  userId: string;
}

export function oauthCallbackUrl(platform: OAuthPlatform): string {
  return `${getAppUrl()}/api/social/callback/${platform}`;
}

export async function setConnectCookie(
  platform: OAuthPlatform,
  userId: string
): Promise<void> {
  const jar = await cookies();
  jar.set(COOKIE_NAME, JSON.stringify({ platform, userId }), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: COOKIE_MAX_AGE,
    path: "/",
  });
}

export async function readConnectCookie(): Promise<ConnectCookie | null> {
  const jar = await cookies();
  const raw = jar.get(COOKIE_NAME)?.value;
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as ConnectCookie;
    if (
      (parsed.platform === "github" || parsed.platform === "discord") &&
      typeof parsed.userId === "string"
    ) {
      return parsed;
    }
  } catch {
    // ignore
  }
  return null;
}

export async function clearConnectCookie(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE_NAME);
}

export function githubAuthorizeUrl(state: string): string {
  const clientId = process.env.GITHUB_CLIENT_ID!;
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: oauthCallbackUrl("github"),
    scope: "read:user",
    state,
  });
  return `https://github.com/login/oauth/authorize?${params}`;
}

export function discordAuthorizeUrl(state: string): string {
  const clientId = process.env.DISCORD_CLIENT_ID!;
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: oauthCallbackUrl("discord"),
    response_type: "code",
    scope: "identify",
    state,
  });
  return `https://discord.com/api/oauth2/authorize?${params}`;
}

export async function exchangeGithubCode(code: string): Promise<{
  login: string;
  html_url: string;
}> {
  const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      client_id: process.env.GITHUB_CLIENT_ID,
      client_secret: process.env.GITHUB_CLIENT_SECRET,
      code,
      redirect_uri: oauthCallbackUrl("github"),
    }),
  });

  const tokenJson = (await tokenRes.json()) as {
    access_token?: string;
    error?: string;
  };
  if (!tokenRes.ok || !tokenJson.access_token) {
    throw new Error(tokenJson.error ?? "GitHub token exchange failed");
  }

  const userRes = await fetch("https://api.github.com/user", {
    headers: {
      Authorization: `Bearer ${tokenJson.access_token}`,
      Accept: "application/json",
      "User-Agent": "DevFolio",
    },
  });
  if (!userRes.ok) throw new Error("GitHub user fetch failed");

  const user = (await userRes.json()) as { login: string; html_url: string };
  return user;
}

export async function exchangeDiscordCode(code: string): Promise<{
  id: string;
  username: string;
  global_name?: string | null;
}> {
  const tokenRes = await fetch("https://discord.com/api/oauth2/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.DISCORD_CLIENT_ID!,
      client_secret: process.env.DISCORD_CLIENT_SECRET!,
      grant_type: "authorization_code",
      code,
      redirect_uri: oauthCallbackUrl("discord"),
    }),
  });

  const tokenJson = (await tokenRes.json()) as {
    access_token?: string;
    error?: string;
  };
  if (!tokenRes.ok || !tokenJson.access_token) {
    throw new Error(tokenJson.error ?? "Discord token exchange failed");
  }

  const userRes = await fetch("https://discord.com/api/users/@me", {
    headers: { Authorization: `Bearer ${tokenJson.access_token}` },
  });
  if (!userRes.ok) throw new Error("Discord user fetch failed");

  return (await userRes.json()) as {
    id: string;
    username: string;
    global_name?: string | null;
  };
}

export function isOAuthPlatform(
  platform: string
): platform is OAuthPlatform {
  return platform === "github" || platform === "discord";
}

export function settingsRedirect(params?: Record<string, string>): string {
  const search = new URLSearchParams({ tab: "social" });
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      search.set(k, v);
    }
  }
  return `/dashboard/settings?${search.toString()}`;
}

export async function saveVerifiedSocialLink(
  userId: string,
  platform: SocialPlatformId,
  connection: { url: string; username?: string }
): Promise<void> {
  const { prisma } = await import("@/lib/prisma");
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new Error("User not found");

  const current =
    typeof user.socialLinks === "object" && user.socialLinks
      ? { ...(user.socialLinks as Record<string, unknown>) }
      : {};

  current[platform] = {
    url: connection.url,
    username: connection.username,
    verified: true,
  };

  await prisma.user.update({
    where: { id: userId },
    data: { socialLinks: current as Prisma.InputJsonValue },
  });
}
