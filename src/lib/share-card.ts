import type { Metadata } from "next";
import type { PortfolioProfile } from "@/types";
import { buildProfileFromDb } from "@/lib/profile-db";
import { cacheGet } from "@/lib/cache";
import { getUserAvatar, getUserByUsername } from "@/lib/roblox";
import { formatNumber } from "@/lib/utils";
import { getAppUrl } from "@/lib/app-url";

/** Lightweight data used for link embeds (Discord, Twitter, iMessage) and the OG image. */
export interface ShareCard {
  username: string;
  displayName: string;
  avatarUrl: string | null;
  claimed: boolean;
  totalGames: number | null;
  totalVisits: number | null;
  livePlayers: number | null;
  topGames: { title: string; visits: number; thumbnailUrl: string }[];
  tagline: string | null;
}

function fromProfile(p: PortfolioProfile, claimed: boolean): ShareCard {
  const topGames = [...p.games]
    .filter((g) => !g.isPrivate)
    .sort((a, b) => b.visits - a.visits)
    .slice(0, 3)
    .map((g) => ({ title: g.title, visits: g.visits, thumbnailUrl: g.thumbnailUrl }));
  return {
    username: p.robloxUsername,
    displayName: p.displayName,
    avatarUrl: p.avatarUrl || null,
    claimed,
    totalGames: p.stats.totalGames,
    totalVisits: p.stats.totalVisits,
    livePlayers: p.stats.livePlayers,
    topGames,
    tagline: p.tagline || null,
  };
}

/**
 * Fast lookup for embeds. Never runs the full game scan (crawlers time out after a few seconds):
 * claimed profile from the DB, else a cached preview, else just the Roblox user + headshot.
 */
export async function getShareCard(identifier: string): Promise<ShareCard | null> {
  try {
    const claimed = await buildProfileFromDb(identifier);
    if (claimed) return fromProfile(claimed, true);
  } catch (err) {
    console.error("[share-card] db lookup failed:", err);
  }

  try {
    const cached = await cacheGet<PortfolioProfile>(`portfolio:v7:${identifier.toLowerCase()}`);
    if (cached && cached.games?.length) return fromProfile(cached, false);
  } catch {
    /* cache optional */
  }

  try {
    const user = await getUserByUsername(identifier);
    if (!user) return null;
    const avatarUrl = await getUserAvatar(user.id).catch(() => "");
    return {
      username: user.name,
      displayName: user.displayName || user.name,
      avatarUrl: avatarUrl || null,
      claimed: false,
      totalGames: null,
      totalVisits: null,
      livePlayers: null,
      topGames: [],
      tagline: null,
    };
  } catch (err) {
    console.error("[share-card] roblox lookup failed:", err);
    return null;
  }
}

export function shareCardMetadata(card: ShareCard, url: string): Metadata {
  const appUrl = getAppUrl();
  const title =
    card.displayName.toLowerCase() === card.username.toLowerCase()
      ? `${card.displayName} · Roblox Developer`
      : `${card.displayName} (@${card.username}) · Roblox Developer`;

  const parts: string[] = [];
  if (card.totalVisits !== null) parts.push(`${formatNumber(card.totalVisits)} visits`);
  if (card.totalGames !== null) parts.push(`${card.totalGames} games`);
  if (card.topGames[0]) parts.push(`top game: ${card.topGames[0].title}`);
  const statsLine = parts.length ? parts.join(" · ") : "Games, visits and live stats";
  const description = card.tagline
    ? `${card.tagline}\n${statsLine}`
    : `${statsLine}. ${card.claimed ? "Verified" : "Live"} Roblox portfolio on DevFolio.`;

  const image = `${appUrl}/api/og/${encodeURIComponent(card.username)}`;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      type: "profile",
      siteName: "DevFolio",
      url,
      images: [{ url: image, width: 1200, height: 630, alt: `${card.displayName} on DevFolio` }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}
