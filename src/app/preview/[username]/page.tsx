import type { Metadata, Viewport } from "next";
import { redirect } from "next/navigation";
import { getShareCard, shareCardMetadata } from "@/lib/share-card";
import { getAppUrl } from "@/lib/app-url";
import { findRegisteredUser } from "@/lib/profile-db";
import { profilePath } from "@/lib/profile-path";
import { PreviewProfileClient } from "./PreviewProfileClient";
import { ProfileNotFound } from "@/components/profile/ProfileNotFound";
import { isPoolExhaustedError } from "@/lib/prisma";

export const viewport: Viewport = { themeColor: "#335fff" };

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;
  try {
    const card = await getShareCard(username);
    if (!card) return { title: "Profile Not Found" };
    return shareCardMetadata(
      card,
      `${getAppUrl()}/preview/${encodeURIComponent(card.username)}`
    );
  } catch (err) {
    console.error("[preview/[username]] generateMetadata failed:", err);
    return { title: "Profile preview" };
  }
}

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
