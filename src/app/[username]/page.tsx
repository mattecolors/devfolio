import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { buildPortfolioProfile } from "@/lib/roblox";
import { ProfileView } from "@/components/profile/ProfileView";

interface PageProps {
  params: { username: string };
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const profile = await buildPortfolioProfile(params.username);

  if (!profile) {
    return { title: "Profile Not Found" };
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://devfolio.gg";

  return {
    title: `${profile.displayName} — Roblox Developer Portfolio`,
    description:
      profile.tagline ||
      `${profile.displayName} has ${profile.stats.totalGames} games with ${profile.stats.totalVisits.toLocaleString()} total visits on DevFolio.`,
    openGraph: {
      title: `${profile.displayName} — DevFolio`,
      description:
        profile.tagline ||
        `Roblox developer with ${profile.stats.totalGames} games and ${profile.stats.totalVisits.toLocaleString()} visits`,
      images: [
        {
          url: `${appUrl}/api/og?username=${encodeURIComponent(params.username)}`,
          width: 1200,
          height: 630,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${profile.displayName} — DevFolio`,
      description:
        profile.tagline ||
        `Roblox developer portfolio on DevFolio`,
      images: [
        `${appUrl}/api/og?username=${encodeURIComponent(params.username)}`,
      ],
    },
  };
}

export default async function PublicProfilePage({ params }: PageProps) {
  const profile = await buildPortfolioProfile(params.username);

  if (!profile) {
    notFound();
  }

  return <ProfileView profile={profile} />;
}
