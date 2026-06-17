import { NextResponse } from "next/server";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import {
  discordAuthorizeUrl,
  githubAuthorizeUrl,
  setConnectCookie,
} from "@/lib/social-oauth";
import { isOAuthConfigured, SOCIAL_PLATFORMS } from "@/lib/social-links";
import { randomBytes } from "crypto";

interface RouteProps {
  params: Promise<{ platform: string }>;
}

function isOAuthPlatform(platform: string): platform is "github" | "discord" {
  return platform === "github" || platform === "discord";
}

export async function GET(_request: Request, { params }: RouteProps) {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  const { platform } = await params;
  if (!isOAuthPlatform(platform)) {
    return NextResponse.json({ error: "Unsupported platform" }, { status: 400 });
  }

  const config = SOCIAL_PLATFORMS.find((p) => p.id === platform);
  if (!config || !isOAuthConfigured(config)) {
    return NextResponse.json(
      { error: `${platform} OAuth is not configured on this server` },
      { status: 503 }
    );
  }

  await setConnectCookie(platform, session.user.id);
  const state = randomBytes(16).toString("hex");

  const authorizeUrl =
    platform === "github"
      ? githubAuthorizeUrl(state)
      : discordAuthorizeUrl(state);

  redirect(authorizeUrl);
}
