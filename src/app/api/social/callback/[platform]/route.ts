import { redirect } from "next/navigation";
import { auth } from "@/auth";
import {
  clearConnectCookie,
  exchangeDiscordCode,
  exchangeGithubCode,
  isOAuthPlatform,
  readConnectCookie,
  saveVerifiedSocialLink,
  settingsRedirect,
} from "@/lib/social-oauth";

interface RouteProps {
  params: Promise<{ platform: string }>;
}

export async function GET(request: Request, { params }: RouteProps) {
  const session = await auth();
  const { platform } = await params;

  if (!session?.user?.id) {
    redirect("/login");
  }

  if (!isOAuthPlatform(platform)) {
    redirect(settingsRedirect({ social_error: "unsupported" }));
  }

  const cookie = await readConnectCookie();
  await clearConnectCookie();

  if (!cookie || cookie.platform !== platform || cookie.userId !== session.user.id) {
    redirect(settingsRedirect({ social_error: "session_expired" }));
  }

  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const oauthError = url.searchParams.get("error");

  if (oauthError || !code) {
    redirect(settingsRedirect({ social_error: oauthError ?? "denied" }));
  }

  try {
    if (platform === "github") {
      const user = await exchangeGithubCode(code);
      await saveVerifiedSocialLink(session.user.id, "github", {
        url: user.html_url,
        username: user.login,
      });
    } else {
      const user = await exchangeDiscordCode(code);
      await saveVerifiedSocialLink(session.user.id, "discord", {
        url: `https://discord.com/users/${user.id}`,
        username: user.global_name ?? user.username,
      });
    }
    redirect(settingsRedirect({ social_connected: platform }));
  } catch (err) {
    console.error(`[social/callback/${platform}]`, err);
    redirect(settingsRedirect({ social_error: "failed" }));
  }
}
