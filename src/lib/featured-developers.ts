const CACHE = { next: { revalidate: 3600 } } as const;

const ROBLOX_HEADERS = {
  Accept: "application/json",
  "Content-Type": "application/json",
};

export const FEATURED_PROFILES_META = [
  {
    username: "Defaultio",
    displayName: "Defaultio",
    tagline: "Creator of Farming and Friends",
    visits: "500M+",
    letter: "D",
    avatarBg: "#7c3aed",
    gameFallbackColors: ["#6d28d9", "#7c3aed", "#8b5cf6"],
  },
  {
    username: "asimo3089",
    displayName: "asimo3089",
    tagline: "Co-creator of Jailbreak",
    visits: "8B+",
    letter: "A",
    avatarBg: "#2563eb",
    gameFallbackColors: ["#1d4ed8", "#2563eb", "#3b82f6"],
  },
  {
    username: "Stickmasterluke",
    displayName: "Stickmasterluke",
    tagline: "Creator of Natural Disaster Survival",
    visits: "1B+",
    letter: "S",
    avatarBg: "#059669",
    gameFallbackColors: ["#047857", "#059669", "#10b981"],
  },
] as const;

export interface FeaturedDeveloper {
  username: string;
  displayName: string;
  tagline: string;
  visits: string;
  letter: string;
  avatarBg: string;
  gameFallbackColors: string[];
  avatarUrl: string | null;
  gameIconUrls: (string | null)[];
}

interface UsernameLookupResponse {
  data: { requestedUsername: string; id: number; name: string }[];
}

interface ThumbnailEntry {
  targetId: number;
  state: string;
  imageUrl?: string;
}

interface ThumbnailResponse {
  data: ThumbnailEntry[];
}

interface GameEntry {
  id: number;
  placeVisits?: number;
}

interface GamesResponse {
  data: GameEntry[];
}

async function fetchAvatars(
  userIds: number[]
): Promise<Map<number, string>> {
  const map = new Map<number, string>();
  if (userIds.length === 0) return map;

  try {
    const res = await fetch(
      `https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${userIds.join(",")}&size=150x150&format=Png&isCircular=true`,
      { headers: { Accept: "application/json" }, ...CACHE }
    );
    if (!res.ok) return map;

    const json = (await res.json()) as ThumbnailResponse;
    for (const entry of json.data ?? []) {
      if (entry.state === "Completed" && entry.imageUrl) {
        map.set(entry.targetId, entry.imageUrl);
      }
    }
  } catch {
    // fall back to letter avatars
  }

  return map;
}

async function fetchTopGameIds(userId: number): Promise<number[]> {
  try {
    const allGames: GameEntry[] = [];
    let cursor: string | undefined;
    let pages = 0;

    do {
      const params = new URLSearchParams({
        sortOrder: "Asc",
        limit: "50",
        accessFilter: "2",
      });
      if (cursor) params.set("cursor", cursor);

      const res = await fetch(
        `https://games.roblox.com/v2/users/${userId}/games?${params}`,
        { headers: { Accept: "application/json" }, ...CACHE }
      );
      if (!res.ok) break;

      const json = (await res.json()) as GamesResponse & {
        nextPageCursor?: string | null;
      };
      allGames.push(...(json.data ?? []));
      cursor = json.nextPageCursor ?? undefined;
      pages++;
    } while (cursor && pages < 20);

    const sorted = [...allGames].sort(
      (a, b) => (b.placeVisits ?? 0) - (a.placeVisits ?? 0)
    );
    return sorted.slice(0, 3).map((g) => g.id);
  } catch {
    return [];
  }
}

async function fetchGameIcons(
  universeIds: number[]
): Promise<Map<number, string>> {
  const map = new Map<number, string>();
  if (universeIds.length === 0) return map;

  const chunkSize = 50;
  for (let i = 0; i < universeIds.length; i += chunkSize) {
    const chunk = universeIds.slice(i, i + chunkSize);
    try {
      const res = await fetch(
        `https://thumbnails.roblox.com/v1/games/icons?universeIds=${chunk.join(",")}&size=150x150&format=Png&returnPolicy=PlaceHolder`,
        { headers: { Accept: "application/json" }, ...CACHE }
      );
      if (!res.ok) continue;

      const json = (await res.json()) as ThumbnailResponse;
      for (const entry of json.data ?? []) {
        if (entry.state === "Completed" && entry.imageUrl) {
          map.set(entry.targetId, entry.imageUrl);
        }
      }
    } catch {
      // fall back to colored placeholders
    }
  }

  return map;
}

export async function getFeaturedDevelopers(): Promise<FeaturedDeveloper[]> {
  const usernames = FEATURED_PROFILES_META.map((p) => p.username);

  let userIdByUsername = new Map<string, number>();

  try {
    const res = await fetch("https://users.roblox.com/v1/usernames/users", {
      method: "POST",
      headers: ROBLOX_HEADERS,
      body: JSON.stringify({
        usernames,
        excludeBannedUsers: false,
      }),
      ...CACHE,
    });

    if (res.ok) {
      const json = (await res.json()) as UsernameLookupResponse;
      for (const user of json.data ?? []) {
        userIdByUsername.set(user.requestedUsername.toLowerCase(), user.id);
      }
    }
  } catch {
    // continue with letter/game fallbacks
  }

  const userIds = FEATURED_PROFILES_META.map(
    (p) => userIdByUsername.get(p.username.toLowerCase()) ?? 0
  ).filter((id) => id > 0);

  const avatarMap = await fetchAvatars(userIds);

  const gameIdsByUser = await Promise.all(
    FEATURED_PROFILES_META.map(async (profile) => {
      const userId = userIdByUsername.get(profile.username.toLowerCase());
      if (!userId) return [] as number[];
      return fetchTopGameIds(userId);
    })
  );

  const allGameIds = [...new Set(gameIdsByUser.flat())];
  const gameIconMap = await fetchGameIcons(allGameIds);

  return FEATURED_PROFILES_META.map((profile, i) => {
    const userId = userIdByUsername.get(profile.username.toLowerCase());
    const avatarUrl = userId ? (avatarMap.get(userId) ?? null) : null;
    const gameIds = gameIdsByUser[i] ?? [];

    const gameIconUrls: (string | null)[] = [0, 1, 2].map((slot) => {
      const id = gameIds[slot];
      if (!id) return null;
      return gameIconMap.get(id) ?? null;
    });

    return {
      username: profile.username,
      displayName: profile.displayName,
      tagline: profile.tagline,
      visits: profile.visits,
      letter: profile.letter,
      avatarBg: profile.avatarBg,
      gameFallbackColors: [...profile.gameFallbackColors],
      avatarUrl,
      gameIconUrls,
    };
  });
}
