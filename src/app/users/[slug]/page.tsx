import type { Metadata } from "next";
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
import { formatNumber } from "@/lib/utils";
import { getAppUrl } from "@/lib/app-url";
import { profilePublicUrl } from "@/lib/profile-path";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug: identifier } = await params;

  try {
    const profile = await buildProfileFromDb(identifier);

    if (!profile) {
      return { title: "Profile Not Found" };
    }

    const appUrl = getAppUrl();
    const slug = profile.slug ?? identifier;
    const title = `${profile.displayName}'s DevFolio — ${profile.stats.totalGames} games, ${formatNumber(profile.stats.totalVisits)} visits`;
    const description =
      profile.tagline ||
      `${profile.displayName} showcases ${profile.stats.totalGames} Roblox games with ${formatNumber(profile.stats.totalVisits)} total visits on DevFolio.`;

    return {
      title,
      description,
      alternates: {
        canonical: profilePublicUrl(slug, appUrl),
      },
      openGraph: {
        title,
        description,
        type: "profile",
        siteName: "DevFolio",
        url: profilePublicUrl(slug, appUrl),
        images: [
          {
            url: `${appUrl}/api/og/${encodeURIComponent(slug)}`,
            width: 1200,
            height: 630,
            alt: `${profile.displayName}'s DevFolio`,
          },
        ],
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: [`${appUrl}/api/og/${encodeURIComponent(slug)}`],
      },
    };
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
