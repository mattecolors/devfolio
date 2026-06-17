const CACHE = { next: { revalidate: 3600 } } as const;

const ROBLOX_HEADERS = {
  Accept: "application/json",
  "Content-Type": "application/json",
};

export const FEATURED_PROFILES_META = [
  {
    username: "Roblox",
    displayName: "Roblox",
    tagline: "The official Roblox account",
    visits: "10B+",
    letter: "R",
    avatarBg: "#e11d48",
    gameFallbackColors: ["#be123c", "#e11d48", "#f43f5e"],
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
    username: "NewFissy",
    displayName: "NewFissy",
    tagline: "Co-creator of Adopt Me!",
    visits: "40B+",
    letter: "N",
    avatarBg: "#ec4899",
    gameFallbackColors: ["#db2777", "#ec4899", "#f472b6"],
  },
  {
    username: "Wolfpaq",
    displayName: "Wolfpaq",
    tagline: "Creator of Brookhaven RP",
    visits: "50B+",
    letter: "W",
    avatarBg: "#22c55e",
    gameFallbackColors: ["#16a34a", "#22c55e", "#4ade80"],
  },
  {
    username: "callmehbob",
    displayName: "callmehbob",
    tagline: "Creator of Royale High",
    visits: "10B+",
    letter: "C",
    avatarBg: "#a855f7",
    gameFallbackColors: ["#9333ea", "#a855f7", "#c084fc"],
  },
  {
    username: "Nikilis",
    displayName: "Nikilis",
    tagline: "Creator of Murder Mystery 2",
    visits: "15B+",
    letter: "N",
    avatarBg: "#dc2626",
    gameFallbackColors: ["#b91c1c", "#dc2626", "#ef4444"],
  },
  {
    username: "coeptus",
    displayName: "coeptus",
    tagline: "Creator of Welcome to Bloxburg",
    visits: "10B+",
    letter: "C",
    avatarBg: "#0ea5e9",
    gameFallbackColors: ["#0284c7", "#0ea5e9", "#38bdf8"],
  },
  {
    username: "Preston",
    displayName: "Preston",
    tagline: "Founder of BIG Games — Pet Simulator",
    visits: "20B+",
    letter: "P",
    avatarBg: "#f59e0b",
    gameFallbackColors: ["#d97706", "#f59e0b", "#fbbf24"],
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
  {
    username: "alexnewtron",
    displayName: "alexnewtron",
    tagline: "Creator of MeepCity",
    visits: "5B+",
    letter: "A",
    avatarBg: "#06b6d4",
    gameFallbackColors: ["#0891b2", "#06b6d4", "#22d3ee"],
  },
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
    username: "badcc",
    displayName: "badcc",
    tagline: "Founder of Mad Studio — Tower of Hell",
    visits: "20B+",
    letter: "B",
    avatarBg: "#f97316",
    gameFallbackColors: ["#ea580c", "#f97316", "#fb923c"],
  },
  {
    username: "Gusmanak",
    displayName: "Gusmanak",
    tagline: "Creator of Apocalypse Rising",
    visits: "500M+",
    letter: "G",
    avatarBg: "#78716c",
    gameFallbackColors: ["#57534e", "#78716c", "#a8a29e"],
  },
  {
    username: "JandelR6",
    displayName: "JandelR6",
    tagline: "Creator of Grow a Garden",
    visits: "5B+",
    letter: "J",
    avatarBg: "#84cc16",
    gameFallbackColors: ["#65a30d", "#84cc16", "#a3e635"],
  },
  {
    username: "litozinnamon",
    displayName: "litozinnamon",
    tagline: "Co-creator of Phantom Forces",
    visits: "3B+",
    letter: "L",
    avatarBg: "#64748b",
    gameFallbackColors: ["#475569", "#64748b", "#94a3b8"],
  },
  {
    username: "Beeism",
    displayName: "Beeism",
    tagline: "Creator of Dress to Impress",
    visits: "2B+",
    letter: "B",
    avatarBg: "#f472b6",
    gameFallbackColors: ["#ec4899", "#f472b6", "#f9a8d4"],
  },
  {
    username: "Dued1",
    displayName: "Dued1",
    tagline: "Creator of Work at a Pizza Place",
    visits: "2B+",
    letter: "D",
    avatarBg: "#ef4444",
    gameFallbackColors: ["#dc2626", "#ef4444", "#f87171"],
  },
  {
    username: "shedletsky",
    displayName: "shedletsky",
    tagline: "Classic Roblox legend",
    visits: "1B+",
    letter: "S",
    avatarBg: "#6366f1",
    gameFallbackColors: ["#4f46e5", "#6366f1", "#818cf8"],
  },
  {
    username: "Bethink",
    displayName: "Bethink",
    tagline: "Creator of Sword Fight on the Heights",
    visits: "500M+",
    letter: "B",
    avatarBg: "#14b8a6",
    gameFallbackColors: ["#0d9488", "#14b8a6", "#2dd4bf"],
  },
  {
    username: "Loleris",
    displayName: "Loleris",
    tagline: "Creator of Flee the Facility",
    visits: "1B+",
    letter: "L",
    avatarBg: "#8b5cf6",
    gameFallbackColors: ["#7c3aed", "#8b5cf6", "#a78bfa"],
  },
  {
    username: "Quenty",
    displayName: "Quenty",
    tagline: "Legendary Roblox open-source developer",
    visits: "500M+",
    letter: "Q",
    avatarBg: "#3b82f6",
    gameFallbackColors: ["#2563eb", "#3b82f6", "#60a5fa"],
  },
  {
    username: "EgoMoose",
    displayName: "EgoMoose",
    tagline: "Creator of Flee the Facility & innovative mechanics",
    visits: "1B+",
    letter: "E",
    avatarBg: "#10b981",
    gameFallbackColors: ["#059669", "#10b981", "#34d399"],
  },
  {
    username: "Crazay3",
    displayName: "Crazay3",
    tagline: "Creator of Arsenal",
    visits: "5B+",
    letter: "C",
    avatarBg: "#eab308",
    gameFallbackColors: ["#ca8a04", "#eab308", "#facc15"],
  },
  {
    username: "LordJDuff",
    displayName: "LordJDuff",
    tagline: "Creator of Deepwoken",
    visits: "500M+",
    letter: "L",
    avatarBg: "#1e3a5f",
    gameFallbackColors: ["#172554", "#1e3a5f", "#1d4ed8"],
  },
  {
    username: "GamerRobot",
    displayName: "GamerRobot",
    tagline: "Creator of Blox Fruits",
    visits: "10B+",
    letter: "G",
    avatarBg: "#2563eb",
    gameFallbackColors: ["#1d4ed8", "#2563eb", "#3b82f6"],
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

export async function getFeaturedDevelopers(
  limit?: number
): Promise<FeaturedDeveloper[]> {
  const meta = limit
    ? FEATURED_PROFILES_META.slice(0, limit)
    : [...FEATURED_PROFILES_META];
  const usernames = meta.map((p) => p.username);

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

  const userIds = meta.map(
    (p) => userIdByUsername.get(p.username.toLowerCase()) ?? 0
  ).filter((id) => id > 0);

  const avatarMap = await fetchAvatars(userIds);

  const gameIdsByUser = await Promise.all(
    meta.map(async (profile) => {
      const userId = userIdByUsername.get(profile.username.toLowerCase());
      if (!userId) return [] as number[];
      return fetchTopGameIds(userId);
    })
  );

  const allGameIds = [...new Set(gameIdsByUser.flat())];
  const gameIconMap = await fetchGameIcons(allGameIds);

  return meta.map((profile, i) => {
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
