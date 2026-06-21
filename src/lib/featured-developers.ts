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
    visits: "Official",
    letter: "R",
    avatarBg: "#e11d48",
    gameFallbackColors: ["#be123c", "#e11d48", "#f43f5e"],
  },
  {
    username: "asimo3089",
    displayName: "asimo3089",
    tagline: "Co-creator of Jailbreak",
    visits: "7.9B",
    letter: "A",
    avatarBg: "#2563eb",
    gameFallbackColors: ["#1d4ed8", "#2563eb", "#3b82f6"],
  },
  {
    username: "NewFissy",
    displayName: "NewFissy",
    tagline: "Co-creator of Adopt Me!",
    visits: "44B",
    letter: "N",
    avatarBg: "#ec4899",
    gameFallbackColors: ["#db2777", "#ec4899", "#f472b6"],
  },
  {
    username: "Wolfpaq",
    displayName: "Wolfpaq",
    tagline: "Creator of Brookhaven RP",
    visits: "84B",
    letter: "W",
    avatarBg: "#22c55e",
    gameFallbackColors: ["#16a34a", "#22c55e", "#4ade80"],
  },
  {
    username: "callmehbob",
    displayName: "callmehbob",
    tagline: "Creator of Royale High",
    visits: "10B",
    letter: "C",
    avatarBg: "#a855f7",
    gameFallbackColors: ["#9333ea", "#a855f7", "#c084fc"],
  },
  {
    username: "Nikilis",
    displayName: "Nikilis",
    tagline: "Creator of Murder Mystery 2",
    visits: "26B",
    letter: "N",
    avatarBg: "#dc2626",
    gameFallbackColors: ["#b91c1c", "#dc2626", "#ef4444"],
  },
  {
    username: "coeptus",
    displayName: "coeptus",
    tagline: "Creator of Welcome to Bloxburg",
    visits: "10B",
    letter: "C",
    avatarBg: "#0ea5e9",
    gameFallbackColors: ["#0284c7", "#0ea5e9", "#38bdf8"],
  },
  {
    username: "BuildIntoGames",
    displayName: "BuildIntoGames",
    tagline: "Creator of Pet Simulator X",
    visits: "9B",
    letter: "B",
    avatarBg: "#f59e0b",
    gameFallbackColors: ["#d97706", "#f59e0b", "#fbbf24"],
  },
  {
    username: "Stickmasterluke",
    displayName: "Stickmasterluke",
    tagline: "Creator of Natural Disaster Survival",
    visits: "4.3B",
    letter: "S",
    avatarBg: "#e2231a",
    gameFallbackColors: ["#a81a14", "#c91d15", "#e2231a"],
  },
  {
    username: "alexnewtron",
    displayName: "alexnewtron",
    tagline: "Creator of MeepCity",
    visits: "16B",
    letter: "A",
    avatarBg: "#06b6d4",
    gameFallbackColors: ["#0891b2", "#06b6d4", "#22d3ee"],
  },
  {
    username: "Defaultio",
    displayName: "Defaultio",
    tagline: "Creator of Lumber Tycoon 2",
    visits: "1.3B",
    letter: "D",
    avatarBg: "#7c3aed",
    gameFallbackColors: ["#6d28d9", "#7c3aed", "#8b5cf6"],
  },
  {
    username: "badcc",
    displayName: "badcc",
    tagline: "Founder of Mad Studio — Tower of Hell",
    visits: "28B",
    letter: "B",
    avatarBg: "#f97316",
    gameFallbackColors: ["#ea580c", "#f97316", "#fb923c"],
  },
  {
    username: "Gusmanak",
    displayName: "Gusmanak",
    tagline: "Creator of Apocalypse Rising",
    visits: "240M",
    letter: "G",
    avatarBg: "#78716c",
    gameFallbackColors: ["#57534e", "#78716c", "#a8a29e"],
  },
  {
    username: "jandel",
    displayName: "jandel",
    tagline: "Lead dev behind Grow a Garden",
    visits: "36B",
    letter: "J",
    avatarBg: "#84cc16",
    gameFallbackColors: ["#65a30d", "#84cc16", "#a3e635"],
  },
  {
    username: "litozinnamon",
    displayName: "litozinnamon",
    tagline: "Co-creator of Phantom Forces",
    visits: "1.8B",
    letter: "L",
    avatarBg: "#64748b",
    gameFallbackColors: ["#475569", "#64748b", "#94a3b8"],
  },
  {
    username: "Gigi_DTI",
    displayName: "Gigi_DTI",
    tagline: "Creator of Dress to Impress",
    visits: "10B",
    letter: "G",
    avatarBg: "#f472b6",
    gameFallbackColors: ["#ec4899", "#f472b6", "#f9a8d4"],
  },
  {
    username: "Dued1",
    displayName: "Dued1",
    tagline: "Creator of Work at a Pizza Place",
    visits: "5.5B",
    letter: "D",
    avatarBg: "#ef4444",
    gameFallbackColors: ["#dc2626", "#ef4444", "#f87171"],
  },
  {
    username: "shedletsky",
    displayName: "shedletsky",
    tagline: "Creator of Sword Fight on the Heights",
    visits: "33M",
    letter: "S",
    avatarBg: "#6366f1",
    gameFallbackColors: ["#4f46e5", "#6366f1", "#818cf8"],
  },
  {
    username: "MrWindy",
    displayName: "MrWindy",
    tagline: "Creator of Flee the Facility",
    visits: "5.7B",
    letter: "M",
    avatarBg: "#0d9488",
    gameFallbackColors: ["#0f766e", "#14b8a6", "#2dd4bf"],
  },
  {
    username: "loleris",
    displayName: "loleris",
    tagline: "Creator of The Mad Murderer",
    visits: "69M",
    letter: "L",
    avatarBg: "#8b5cf6",
    gameFallbackColors: ["#7c3aed", "#8b5cf6", "#a78bfa"],
  },
  {
    username: "SpacemanIgloo",
    displayName: "SpacemanIgloo",
    tagline: "Founder of ROLVe — Arsenal",
    visits: "6.2B",
    letter: "S",
    avatarBg: "#eab308",
    gameFallbackColors: ["#ca8a04", "#eab308", "#facc15"],
  },
  {
    username: "mygame43",
    displayName: "mygame43",
    tagline: "Co-creator of Blox Fruits",
    visits: "62B",
    letter: "M",
    avatarBg: "#2563eb",
    gameFallbackColors: ["#1d4ed8", "#2563eb", "#3b82f6"],
  },
  {
    username: "Ragoozer",
    displayName: "Ragoozer",
    tagline: "Creator of Deepwoken",
    visits: "1.6B",
    letter: "R",
    avatarBg: "#1e3a5f",
    gameFallbackColors: ["#172554", "#1e3a5f", "#1d4ed8"],
  },
  {
    username: "Cracky4",
    displayName: "Cracky4",
    tagline: "Creator of Break In (Story)",
    visits: "3B",
    letter: "C",
    avatarBg: "#b45309",
    gameFallbackColors: ["#92400e", "#b45309", "#d97706"],
  },
  {
    username: "rip_indra",
    displayName: "rip_indra",
    tagline: "Co-creator of Blox Fruits",
    visits: "62B",
    letter: "R",
    avatarBg: "#1d4ed8",
    gameFallbackColors: ["#1e40af", "#2563eb", "#3b82f6"],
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
