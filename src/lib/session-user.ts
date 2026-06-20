import { auth, signOut } from "@/auth";
import { prisma } from "@/lib/prisma";
import type { Session } from "next-auth";

const sessionUserSelect = {
  id: true,
  role: true,
  robloxUsername: true,
  displayName: true,
  avatarUrl: true,
  slug: true,
  bannedUntil: true,
  banPermanent: true,
  banReason: true,
  isPublic: true,
  socialLinks: true,
} as const;

export type SessionUser = {
  id: string;
  role: string;
  robloxUsername: string;
  displayName: string;
  avatarUrl: string;
  slug: string;
  bannedUntil: Date | null;
  banPermanent: boolean;
  banReason: string | null;
  isPublic: boolean;
  socialLinks: unknown;
};

export type SessionLoadResult =
  | { ok: true; session: Session; user: SessionUser }
  | { ok: false; reason: "no_session" }
  | { ok: false; reason: "user_not_found"; sessionUserId: string };

export async function loadSessionUser(): Promise<SessionLoadResult> {
  const session = await auth();

  if (!session?.user?.id) {
    console.warn("[loadSessionUser] no session or missing token.id");
    return { ok: false, reason: "no_session" };
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: sessionUserSelect,
  });

  if (!user) {
    console.error("[loadSessionUser] DB user not found for valid session", {
      sessionUserId: session.user.id,
    });
    return {
      ok: false,
      reason: "user_not_found",
      sessionUserId: session.user.id,
    };
  }

  return { ok: true, session, user };
}

/** Clears server session cookie — use when JWT references a deleted/missing user. */
export async function invalidateStaleSession(redirectTo: string): Promise<void> {
  console.warn("[invalidateStaleSession] signing out stale session", {
    redirectTo,
  });
  await signOut({ redirectTo });
}

export async function requireSessionUser(): Promise<
  { session: Session; user: SessionUser } | null
> {
  const result = await loadSessionUser();
  if (!result.ok) return null;
  return { session: result.session, user: result.user };
}
