import { unstable_noStore as noStore } from "next/cache";
import { formatNumber, getLikeRatio } from "@/lib/utils";
import { mapGenre } from "@/lib/genres";

const CACHE = { next: { revalidate: 300 } } as const;
const MIN_VISITS = 100_000;

export const HERO_GAME_UNIVERSE_IDS = [
  223085614, // Adopt Me
  2753915549, // Blox Fruits
  4924922222, // Brookhaven
  6284583030, // Pet Simulator X
  142823291, // Murder Mystery 2
  1060560960, // Tower of Hell
  606849621, // Jailbreak
  286090429, // Arsenal
  189928397, // Natural Disaster Survival
  379873050, // MeepCity
  735030788, // Royale High
  4924712276, // Piggy
  192800, // Work at a Pizza Place
] as const;

const ALLOWED_IDS = new Set<number>(HERO_GAME_UNIVERSE_IDS);

export interface HeroGameData {
  universeId: number;
  rootPlaceId: number;
  title: string;
  thumbnailUrl: string | null;
  visits: number;
  playing: number;
  upVotes: number;
  downVotes: number;
  likeRatio: number;
  genre: string | null;
  playUrl: string;
}

interface GameApiEntry {
  id: number;
  rootPlaceId?: number;
  name: string;
  visits?: number;
  playing?: number;
  genre?: string;
}

interface ThumbnailEntry {
  targetId: number;
  state: string;
  imageUrl?: string;
}

function shuffleIds(ids: readonly number[]): number[] {
  const copy = [...ids];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

async function fetchGameDetails(
  universeId: number
): Promise<GameApiEntry | null> {
  if (!ALLOWED_IDS.has(universeId)) return null;

  try {
    const res = await fetch(
      `https://games.roblox.com/v1/games?universeIds=${universeId}`,
      { headers: { Accept: "application/json" }, ...CACHE }
    );
    if (!res.ok) return null;
    const json = (await res.json()) as { data?: GameApiEntry[] };
    const game = json.data?.[0];
    if (!game || game.id !== universeId) return null;
    return game;
  } catch {
    return null;
  }
}

async function fetchGameVotes(
  universeId: number
): Promise<{ upVotes: number; downVotes: number }> {
  if (!ALLOWED_IDS.has(universeId)) {
    return { upVotes: 0, downVotes: 0 };
  }

  try {
    const res = await fetch(
      `https://games.roblox.com/v1/games/${universeId}/votes`,
      { headers: { Accept: "application/json" }, ...CACHE }
    );
    if (!res.ok) return { upVotes: 0, downVotes: 0 };
    return (await res.json()) as { upVotes: number; downVotes: number };
  } catch {
    return { upVotes: 0, downVotes: 0 };
  }
}

async function fetchGameThumbnail(
  universeId: number
): Promise<string | null> {
  if (!ALLOWED_IDS.has(universeId)) return null;

  try {
    const res = await fetch(
      `https://thumbnails.roblox.com/v1/games/icons?universeIds=${universeId}&size=512x512&format=Png&returnPolicy=PlaceHolder`,
      { headers: { Accept: "application/json" }, ...CACHE }
    );
    if (!res.ok) return null;
    const json = (await res.json()) as { data?: ThumbnailEntry[] };
    const entry = json.data?.[0];
    if (
      entry?.targetId === universeId &&
      entry.state === "Completed" &&
      entry.imageUrl
    ) {
      return entry.imageUrl;
    }
    return null;
  } catch {
    return null;
  }
}

const FALLBACK_GAME: HeroGameData = {
  universeId: 606849621,
  rootPlaceId: 606849621,
  title: "Jailbreak",
  thumbnailUrl: null,
  visits: 8_000_000_000,
  playing: 12_000,
  upVotes: 2_500_000,
  downVotes: 180_000,
  likeRatio: 93,
  genre: "Action",
  playUrl: "https://www.roblox.com/games/606849621",
};

async function buildHeroGame(universeId: number): Promise<HeroGameData | null> {
  if (!ALLOWED_IDS.has(universeId)) return null;

  const [game, votes, thumbnailUrl] = await Promise.all([
    fetchGameDetails(universeId),
    fetchGameVotes(universeId),
    fetchGameThumbnail(universeId),
  ]);

  if (!game?.rootPlaceId) return null;

  const visits = game.visits ?? 0;
  if (visits < MIN_VISITS) return null;

  const upVotes = votes.upVotes ?? 0;
  const downVotes = votes.downVotes ?? 0;

  return {
    universeId: game.id,
    rootPlaceId: game.rootPlaceId,
    title: game.name,
    thumbnailUrl,
    visits,
    playing: game.playing ?? 0,
    upVotes,
    downVotes,
    likeRatio: getLikeRatio(upVotes, downVotes),
    genre: game.genre ? mapGenre(game.genre) : null,
    playUrl: `https://www.roblox.com/games/${game.rootPlaceId}`,
  };
}

export async function getHeroGame(): Promise<HeroGameData> {
  noStore();

  const candidates = shuffleIds(HERO_GAME_UNIVERSE_IDS);

  for (const universeId of candidates) {
    const game = await buildHeroGame(universeId);
    if (game) return game;
  }

  const jailbreak = await buildHeroGame(606849621);
  return jailbreak ?? FALLBACK_GAME;
}

export function formatHeroVisits(visits: number): string {
  return `${formatNumber(visits)} visits`;
}
