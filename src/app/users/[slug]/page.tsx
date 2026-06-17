import { notFound, permanentRedirect } from "next/navigation";
import type { Metadata } from "next";
import { buildProfileFromDb, findPublicUser } from "@/lib/profile-db";
import { ProfileView } from "@/components/profile/ProfileView";
import { ProfileViewTracker } from "@/components/profile/ProfileViewTracker";
import { formatNumber } from "@/lib/utils";
import { getAppUrl } from "@/lib/app-url";
import { profilePath, profilePublicUrl } from "@/lib/profile-path";

interface PageProps {
  params: Promise<{ slug: string }>;
}

function canonicalSlugFor(identifier: string, userSlug: string) {
  return identifier.toLowerCase() === userSlug.toLowerCase()
    ? null
    : userSlug;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug: identifier } = await params;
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
}

export default async function PublicProfilePage({ params }: PageProps) {
  const { slug: identifier } = await params;
  const user = await findPublicUser(identifier);

  if (!user) {
    notFound();
  }

  const redirectSlug = canonicalSlugFor(identifier, user.slug);
  if (redirectSlug) {
    permanentRedirect(profilePath(redirectSlug));
  }

  const profile = await buildProfileFromDb(user.slug);
  if (!profile) {
    notFound();
  }

  return (
    <>
      <ProfileViewTracker slug={user.slug} />
      <ProfileView profile={profile} />
    </>
  );
}
