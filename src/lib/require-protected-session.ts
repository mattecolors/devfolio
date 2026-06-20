import { redirect } from "next/navigation";
import {
  invalidateStaleSession,
  loadSessionUser,
} from "@/lib/session-user";
import { isUserBanned } from "@/lib/admin-auth";

export async function requireProtectedSession(logPrefix: string) {
  const result = await loadSessionUser();

  if (!result.ok) {
    if (result.reason === "user_not_found") {
      console.error(`[${logPrefix}] stale session — signing out`, {
        sessionUserId: result.sessionUserId,
      });
      await invalidateStaleSession("/login?error=SessionInvalid");
    }
    console.warn(`[${logPrefix}] no session — redirecting to login`);
    redirect("/login");
  }

  if (isUserBanned(result.user)) {
    console.warn(`[${logPrefix}] banned user blocked`, {
      userId: result.user.id,
    });
    redirect("/banned");
  }

  return result;
}
