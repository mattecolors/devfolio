import type { Metadata, Viewport } from "next";
import { getShareCard, shareCardMetadata } from "@/lib/share-card";
import {
  buildProfileFromDb,
  buildProfileFromUser,
  findPublicUser,
} from "@/lib/profile-db";
import { ProfileView } from "@/components/profile/ProfileView";
import { ProfileViewTracker } from "@/components/profile/ProfileViewTracker";
import { CanonicalSlugRedirect } from "@/components/profile/CanonicalSlugRedirect";
import { UnclaimedProfileRedirect } from "@/components/profile/UnclaimedProfileRedirect";
import { ProfileLoadError } from "@/components/profile/ProfileLoadError";
import { getAppUrl } from "@/lib/app-url";
import { profilePublicUrl } from "@/lib/profile-path";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export const viewport: Viewport = { themeColor: "#335fff" };

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug: identifier } = await params;
  const appUrl = getAppUrl();

  try {
    const card = await getShareCard(identifier);
    if (!card) return { title: "Profile Not Found" };
    const url = card.claimed
      ? profilePublicUrl(identifier, appUrl)
      : `${appUrl}/preview/${encodeURIComponent(card.username)}`;
    return shareCardMetadata(card, url);
  } catch (err) {
    console.error("[users/[slug]] generateMetadata failed:", err);
    return { title: "Profile" };
  }
}

export default async function PublicProfilePage({ params }: PageProps) {
  const { slug: identifier } = await params;

  try {
    const user = await findPublicUser(identifier);

    if (!user) {
      return <UnclaimedProfileRedirect username={identifier} />;
    }

    const profile = await buildProfileFromUser(user);

    return (
      <>
        <CanonicalSlugRedirect requested={identifier} canonical={user.slug} />
        <ProfileViewTracker slug={user.slug} />
        <ProfileView profile={profile} />
      </>
    );
  } catch (err) {
    console.error("[users/[slug]] profile load failed:", err);
    return <ProfileLoadError username={identifier} />;
  }
}
