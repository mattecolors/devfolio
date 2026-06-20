import { redirect } from "next/navigation";
import { auth, signOut } from "@/auth";
import { prisma } from "@/lib/prisma";
import { isUserBanned } from "@/lib/admin-auth";
import { LoginClient } from "./LoginClient";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; error?: string }>;
}) {
  const params = await searchParams;
  const rawCallback = params.callbackUrl ?? "/dashboard";
  const callbackUrl = rawCallback.startsWith("/") ? rawCallback : "/dashboard";

  const session = await auth();

  if (session?.user?.id) {
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        bannedUntil: true,
        banPermanent: true,
        banReason: true,
      },
    });

    if (!user) {
      console.error("[login/page] session without DB user — signing out", {
        sessionUserId: session.user.id,
      });
      await signOut({ redirectTo: "/login?error=SessionInvalid" });
    }

    if (user && isUserBanned(user)) {
      console.warn("[login/page] banned user at login", { userId: user.id });
      // Show login with suspension error; do not auto-redirect.
    } else if (user) {
      console.log("[login/page] server session valid — redirecting", {
        userId: user.id,
        callbackUrl,
      });
      redirect(callbackUrl);
    }
  }

  return <LoginClient authError={params.error ?? null} />;
}
