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

export interface SocialLinks {
  twitter?: string;
  discord?: string;
  youtube?: string;
  github?: string;
  website?: string;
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
  genre: string;
  verificationScore: number;
  verificationStatus: "verified" | "claimed";
  lastSynced: string;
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
}

export const ACCENT_PRESETS: Record<
  AccentPreset,
  { name: string; color: string; gradient: string }
> = {
  midnight: {
    name: "Midnight",
    color: "#00d4aa",
    gradient: "from-teal-500/20 via-slate-900 to-slate-950",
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
    color: "#00d4aa",
    gradient: "from-teal-500/20 via-slate-900 to-slate-950",
  },
};

export const DEFAULT_THEME: ProfileTheme = {
  layout: "grid",
  accentColor: "#00d4aa",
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
};
