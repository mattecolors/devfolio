import { formatNumber, getLikeRatio } from "@/lib/utils";
import { mapGenre } from "@/lib/genres";

/** Roblox responses are reused for 2 minutes so the homepage can be cached between visits. */
const NO_STORE = { next: { revalidate: 120 } };
const MIN_VISITS = 100_000;

/**
 * Verified universe IDs (resolved from place IDs via Roblox place→universe API).
 * Old list mistakenly used place IDs as universe IDs.
 */
export const HERO_GAME_UNIVERSE_IDS = [
  383310974, // Adopt Me (place 920587237)
  994732206, // Blox Fruits (place 2753915549)
  1686885941, // Brookhaven (place 4924922222)
  2316994223, // Pet Simulator X (place 6284583030)
  66654135, // Murder Mystery 2 (place 142823291)
  703124385, // Tower of Hell (place 1962086868)
  111958650, // Arsenal (place 286090429)
  65241, // Natural Disaster Survival (place 189707)
  140239261, // MeepCity (place 370731277)
  321778215, // Royale High (place 735030788)
  1516533665, // Piggy (place 4623386862)
  47545, // Work at a Pizza Place (place 192800)
] as const;

/** Badimo Jailbreak — universe 245662005, place 606849621 (NOT a universe ID). */
const JAILBREAK_UNIVERSE_ID = 245662005;
const JAILBREAK_PLACE_ID = 606849621;
const JAILBREAK_CREATOR = "Badimo";

const ALLOWED_IDS = new Set<number>([
  ...HERO_GAME_UNIVERSE_IDS,
  JAILBREAK_UNIVERSE_ID,
]);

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
  creator?: { name?: string; type?: string };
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

/** Skip fan replicas; Badimo Jailbreak is allowed with normalized title. */
function isReplicaGame(game: GameApiEntry): boolean {
  const name = game.name.toLowerCase();
  if (name.includes("replays") || name.includes("replica") || name.includes("fan")) {
    const creator = game.creator?.name ?? "";
    return !creator.includes(JAILBREAK_CREATOR);
  }
  return false;
}

function normalizeHeroTitle(game: GameApiEntry): string {
  if (
    game.id === JAILBREAK_UNIVERSE_ID &&
    game.rootPlaceId === JAILBREAK_PLACE_ID
  ) {
    return "Jailbreak";
  }
  return game.name;
}

async function fetchGameDetails(
  universeId: number
): Promise<GameApiEntry | null> {
  if (!ALLOWED_IDS.has(universeId)) return null;

  try {
    const res = await fetch(
      `https://games.roblox.com/v1/games?universeIds=${universeId}`,
      { headers: { Accept: "application/json" }, ...NO_STORE }
    );
    if (!res.ok) return null;
    const json = (await res.json()) as { data?: GameApiEntry[] };
    const game = json.data?.[0];
    if (!game || game.id !== universeId) return null;
    if (isReplicaGame(game)) {
      console.log(`[hero-game] skipping replica: ${game.name} (${universeId})`);
      return null;
    }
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
      { headers: { Accept: "application/json" }, ...NO_STORE }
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

  const url = `https://thumbnails.roblox.com/v1/games/icons?universeIds=${universeId}&size=512x512&format=Png&returnPolicy=PlaceHolder`;

  try {
    const res = await fetch(url, {
      headers: { Accept: "application/json" },
      ...NO_STORE,
    });
    const json = (await res.json()) as { data?: ThumbnailEntry[] };
    console.log(
      `[hero-game] thumbnail API universeId=${universeId} status=${res.status} data=`,
      JSON.stringify(json.data?.[0] ?? null)
    );

    if (!res.ok) return null;
    const entry = json.data?.[0];
    if (entry?.imageUrl) {
      try {
        const hostname = new URL(entry.imageUrl).hostname;
        console.log(
          `[hero-game] thumbnail hostname for ${universeId}: ${hostname}`
        );
      } catch {
        // ignore invalid URL
      }
    }

    if (
      entry?.targetId === universeId &&
      entry.state === "Completed" &&
      entry.imageUrl
    ) {
      return entry.imageUrl;
    }
    return null;
  } catch (err) {
    console.error(`[hero-game] thumbnail fetch failed for ${universeId}:`, err);
    return null;
  }
}

const FALLBACK_GAME: HeroGameData = {
  universeId: JAILBREAK_UNIVERSE_ID,
  rootPlaceId: JAILBREAK_PLACE_ID,
  title: "Jailbreak",
  thumbnailUrl: null,
  visits: 8_000_000_000,
  playing: 12_000,
  upVotes: 2_500_000,
  downVotes: 180_000,
  likeRatio: 93,
  genre: "Action",
  playUrl: `https://www.roblox.com/games/${JAILBREAK_PLACE_ID}`,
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
    title: normalizeHeroTitle(game),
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

  const candidates = shuffleIds(HERO_GAME_UNIVERSE_IDS);

  for (const universeId of candidates) {
    const game = await buildHeroGame(universeId);
    if (game) return game;
  }

  const jailbreak = await buildHeroGame(JAILBREAK_UNIVERSE_ID);
  if (jailbreak) return jailbreak;

  const fallbackThumb = await fetchGameThumbnail(JAILBREAK_UNIVERSE_ID);
  return { ...FALLBACK_GAME, thumbnailUrl: fallbackThumb };
}

export function formatHeroVisits(visits: number): string {
  return `${formatNumber(visits)} visits`;
}
