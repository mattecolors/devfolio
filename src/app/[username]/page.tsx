import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { buildPortfolioProfile } from "@/lib/roblox";
import { ProfileView } from "@/components/profile/ProfileView";
import { formatNumber } from "@/lib/utils";

interface PageProps {
  params: Promise<{ username: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { username } = await params;
  const profile = await buildPortfolioProfile(username);

  if (!profile) {
    return { title: "Profile Not Found" };
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://devfolio.gg";
  const title = `${profile.displayName}'s DevFolio — ${profile.stats.totalGames} games, ${formatNumber(profile.stats.totalVisits)} visits`;
  const description =
    profile.tagline ||
    `${profile.displayName} showcases ${profile.stats.totalGames} Roblox games with ${formatNumber(profile.stats.totalVisits)} total visits on DevFolio.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "profile",
      siteName: "DevFolio",
      images: [
        {
          url: `${appUrl}/api/og?username=${encodeURIComponent(username)}`,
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
      images: [
        `${appUrl}/api/og?username=${encodeURIComponent(username)}`,
      ],
    },
  };
}

export default async function PublicProfilePage({ params }: PageProps) {
  const { username } = await params;
  const profile = await buildPortfolioProfile(username);

  if (!profile) {
    notFound();
  }

  return <ProfileView profile={profile} />;
}
