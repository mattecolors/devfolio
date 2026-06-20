import { redirect } from "next/navigation";
import { findRegisteredUser } from "@/lib/profile-db";
import { profilePath } from "@/lib/profile-path";
import { PreviewProfileClient } from "./PreviewProfileClient";
import { ProfileNotFound } from "@/components/profile/ProfileNotFound";
import { isPoolExhaustedError } from "@/lib/prisma";

export default async function PreviewProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;

  try {
    const user = await findRegisteredUser(username);

    if (user) {
      redirect(profilePath(user.slug));
    }

    return <PreviewProfileClient />;
  } catch (err) {
    console.error("[preview/[username]] lookup failed:", err);
    const poolBusy = isPoolExhaustedError(err);
    return (
      <ProfileNotFound
        username={username}
        variant="error"
        error={
          poolBusy
            ? "The database is busy right now. Please try again in a few seconds."
            : "Please try again in a moment."
        }
      />
    );
  }
}
