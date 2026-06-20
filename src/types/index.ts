export type LayoutType = "grid" | "bento" | "magazine" | "minimal";
export type AccentPreset = "midnight" | "aurora" | "ember" | "glacier" | "custom";
export type CardStyle = "default" | "glass" | "outlined" | "elevated";
export type FontPair = "default" | "mono" | "editorial" | "clean";
export type BackgroundType = "solid" | "gradient" | "noise" | "mesh";

export interface CustomSection {
  id: string;
  type: "about" | "tech-stack" | "open-to-work" | "building" | "custom";
  title?: string;
  content: string;
  visible: boolean;
}

export type SocialPlatformId =
  | "twitter"
  | "discord"
  | "youtube"
  | "github"
  | "website";

export interface SocialConnection {
  url: string;
  username?: string;
  verified?: boolean;
}

/** @deprecated Use SocialConnection objects; strings supported for legacy data */
export interface SocialLinks {
  twitter?: string | SocialConnection;
  discord?: string | SocialConnection;
  youtube?: string | SocialConnection;
  github?: string | SocialConnection;
  website?: string | SocialConnection;
}

export interface ProfileTheme {
  layout: LayoutType;
  accentColor: string;
  accentPreset: AccentPreset;
  background: {
    type: BackgroundType;
    value: string;
  };
  cardStyle: CardStyle;
  fontPair: FontPair;
  pinnedGameId?: string;
  customSections: CustomSection[];
  socialLinks: SocialLinks;
  bio: string;
  tagline: string;
  includeGroupGames: boolean;
}

export interface RobloxUser {
  id: number;
  name: string;
  displayName: string;
  description: string;
  created: string;
  isBanned: boolean;
}

export interface RobloxGame {
  id: number;
  rootPlaceId: number;
  name: string;
  description: string;
  creator: {
    id: number;
    name: string;
    type: string;
  };
  placeVisits: number;
  created?: string;
  rootPlace?: { id: number; type: string };
}

export interface RobloxGameStats {
  id: number;
  name: string;
  visits: number;
  playing: number;
  favoritedCount: number;
  genre: string;
}

export interface RobloxGameVotes {
  upVotes: number;
  downVotes: number;
}

export interface PortfolioGame {
  universeId: string;
  placeId: string;
  title: string;
  thumbnailUrl: string;
  visits: number;
  likes: number;
  dislikes: number;
  concurrent: number;
  favorites: number;
  genre: string | null;
  verificationScore: number;
  verificationStatus: "verified" | "unverified" | "suspicious" | "role_mismatch";
  verificationNote?: string;
  isGroupGame: boolean;
  groupName?: string;
  groupId?: string;
  isPrivate: boolean;
  isSolo: boolean;
  createdAt?: string;
  lastSynced: string;
}

export interface SyncProgress {
  phase: "loading_solo" | "verifying_groups" | "complete";
  soloGamesLoaded: number;
  groupsTotal: number;
  groupsProcessed: number;
  gamesFoundSoFar: number;
}

export interface PortfolioProfile {
  robloxId: string;
  robloxUsername: string;
  displayName: string;
  avatarUrl: string;
  bio: string;
  tagline: string;
  accountAge: string;
  accountCreated: string;
  memberSinceYear: number;
  theme: ProfileTheme;
  games: PortfolioGame[];
  stats: {
    totalVisits: number;
    totalGames: number;
    avgRating: number;
    livePlayers: number;
  };
  lastUpdated: string;
  cached: boolean;
  apiError?: boolean;
  groupSyncStatus?: "complete" | "syncing" | "partial";
  groupChunkNext?: number | null;
  groupChunksTotal?: number;
  /** New group games from the current chunk only — client merges across chunks. */
  chunkGames?: PortfolioGame[];
  /** Unified sync progress — single source of truth for loading UI */
  syncProgress?: SyncProgress;
  slug?: string;
  isClaimed?: boolean;
}

export const ACCENT_PRESETS: Record<
  AccentPreset,
  { name: string; color: string; gradient: string }
> = {
  midnight: {
    name: "Midnight",
    color: "#34d399",
    gradient: "from-emerald-500/20 via-slate-900 to-slate-950",
  },
  aurora: {
    name: "Aurora",
    color: "#7c3aed",
    gradient: "from-violet-500/20 via-slate-900 to-slate-950",
  },
  ember: {
    name: "Ember",
    color: "#f97316",
    gradient: "from-orange-500/20 via-slate-900 to-slate-950",
  },
  glacier: {
    name: "Glacier",
    color: "#38bdf8",
    gradient: "from-sky-400/20 via-slate-900 to-slate-950",
  },
  custom: {
    name: "Custom",
    color: "#34d399",
    gradient: "from-emerald-500/20 via-slate-900 to-slate-950",
  },
};

export const DEFAULT_THEME: ProfileTheme = {
  layout: "grid",
  accentColor: "#34d399",
  accentPreset: "midnight",
  background: {
    type: "noise",
    value: "slate-950",
  },
  cardStyle: "default",
  fontPair: "default",
  customSections: [],
  socialLinks: {},
  bio: "",
  tagline: "",
  includeGroupGames: true,
};
