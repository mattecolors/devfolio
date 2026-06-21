import { cache } from "react";
import { prisma, withDbRetry } from "@/lib/prisma";
import {
  DEFAULT_THEME,
  type PortfolioGame,
  type PortfolioProfile,
  type ProfileTheme,
} from "@/types";
import { getMemberSinceYear, getAccountAge } from "@/lib/utils";
import { getUserById } from "@/lib/roblox";
import { buildPortfolioStats } from "@/lib/visit-stats";
import { filterBlacklistedGames } from "@/lib/group-blacklist";

function parseTheme(raw: unknown): ProfileTheme {
  if (!raw || typeof raw !== "object") return DEFAULT_THEME;
  return { ...DEFAULT_THEME, ...(raw as Partial<ProfileTheme>) };
}

function dbGameToPortfolio(game: {
  universeId: string;
  placeId: string;
  title: string;
  thumbnailUrl: string | null;
  visits: bigint;
  likes: number;
  dislikes: number;
  concurrent: number;
  favorites: number;
  genre: string | null;
  verificationScore: number;
  verificationStatus: string;
  verificationReason: string | null;
  isGroupGame: boolean;
  groupName: string | null;
  groupId: string | null;
  isPrivate: boolean;
  lastSynced: Date;
  createdAt: Date;
}): PortfolioGame {
  const status =
    game.verificationStatus === "verified" || game.verificationScore >= 70
      ? "verified"
      : game.verificationStatus === "role_mismatch" ||
          game.verificationReason?.includes("role mismatch")
        ? "role_mismatch"
        : game.verificationStatus === "suspicious"
          ? "suspicious"
          : "unverified";

  return {
    universeId: game.universeId,
    placeId: game.placeId,
    title: game.title,
    thumbnailUrl: game.thumbnailUrl ?? "",
    visits: Number(game.visits),
    likes: game.likes,
    dislikes: game.dislikes,
    concurrent: game.concurrent,
    favorites: game.favorites,
    genre: game.genre,
    verificationScore: game.verificationScore,
    verificationStatus: status,
    verificationNote:
      status === "role_mismatch" || status === "suspicious"
        ? (game.verificationReason ?? "Unverified (role mismatch)")
        : undefined,
    isGroupGame: game.isGroupGame,
    groupName: game.groupName ?? undefined,
    groupId: game.groupId ?? undefined,
    isPrivate: game.isPrivate,
    isSolo: !game.isGroupGame,
    createdAt: game.createdAt.toISOString(),
    lastSynced: game.lastSynced.toISOString(),
  };
}

function buildStats(games: PortfolioGame[], label = "db-profile") {
  return buildPortfolioStats(games, label);
}

const publicUserInclude = {
  games: { where: { isVisible: true }, orderBy: { sortOrder: "asc" as const } },
  customSections: {
    where: { isVisible: true },
    orderBy: { sortOrder: "asc" as const },
  },
};

export type PublicUserRecord = NonNullable<
  Awaited<ReturnType<typeof findPublicUserUncached>>
>;

async function findRegisteredUserUncached(identifier: string) {
  const trimmed = identifier.trim();
  if (!trimmed) return null;

  return withDbRetry(() =>
    prisma.user.findFirst({
      where: {
        OR: [
          { slug: { equals: trimmed, mode: "insensitive" } },
          { robloxUsername: { equals: trimmed, mode: "insensitive" } },
        ],
      },
      select: { id: true, slug: true, robloxUsername: true },
    })
  );
}

async function findPublicUserUncached(identifier: string) {
  const trimmed = identifier.trim();
  if (!trimmed) return null;

  return withDbRetry(() =>
    prisma.user.findFirst({
      where: {
        isPublic: true,
        OR: [
          { slug: { equals: trimmed, mode: "insensitive" } },
          { robloxUsername: { equals: trimmed, mode: "insensitive" } },
        ],
      },
      include: publicUserInclude,
    })
  );
}

/** Deduped per request — generateMetadata + page share one query. */
export const findRegisteredUser = cache(findRegisteredUserUncached);
export const findPublicUser = cache(findPublicUserUncached);

export async function getUserBySlug(slug: string) {
  return findPublicUser(slug);
}

export async function isUsernameClaimed(username: string): Promise<boolean> {
  const user = await withDbRetry(() =>
    prisma.user.findFirst({
      where: {
        OR: [
          { robloxUsername: { equals: username, mode: "insensitive" } },
          { slug: { equals: username, mode: "insensitive" } },
        ],
      },
      select: { id: true },
    })
  );
  return !!user;
}

export async function buildProfileFromUser(
  user: PublicUserRecord
): Promise<PortfolioProfile> {
  const theme = parseTheme(user.theme);
  const socialLinks =
    (user.socialLinks as ProfileTheme["socialLinks"]) ?? theme.socialLinks;

  let accountCreated = user.createdAt.toISOString();
  let accountAge = "DevFolio member";

  try {
    const robloxUser = await getUserById(parseInt(user.robloxId, 10));
    accountCreated = robloxUser.created;
    accountAge = getAccountAge(robloxUser.created);
  } catch {
    // use fallback
  }

  const rawGames = user.games.map(dbGameToPortfolio);
  const games = await filterBlacklistedGames(rawGames);

  const mergedTheme: ProfileTheme = {
    ...theme,
    bio: user.bio ?? theme.bio,
    tagline: user.tagline ?? theme.tagline,
    socialLinks: { ...theme.socialLinks, ...socialLinks },
    customSections: user.customSections.map((s) => {
      const content = s.content as Record<string, unknown>;
      return {
        id: s.id,
        type: s.type as ProfileTheme["customSections"][0]["type"],
        title: (content.title as string) ?? undefined,
        content: (content.text as string) ?? JSON.stringify(content),
        visible: s.isVisible,
      };
    }),
  };

  const lastSynced = user.games.reduce(
    (latest, g) => (g.lastSynced > latest ? g.lastSynced : latest),
    user.updatedAt
  );

  return {
    robloxId: user.robloxId,
    robloxUsername: user.robloxUsername,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl,
    bio: mergedTheme.bio,
    tagline: mergedTheme.tagline,
    accountAge,
    accountCreated,
    memberSinceYear: getMemberSinceYear(accountCreated),
    theme: mergedTheme,
    games,
    stats: buildStats(games, user.slug),
    lastUpdated: lastSynced.toISOString(),
    cached: false,
    slug: user.slug,
    isClaimed: true,
  };
}

export async function buildProfileFromDb(
  identifier: string
): Promise<PortfolioProfile | null> {
  const user = await findPublicUser(identifier);
  if (!user) return null;
  return buildProfileFromUser(user);
}

export async function recordProfileView(
  identifier: string,
  viewerUserId?: string
): Promise<void> {
  const user = await findPublicUser(identifier);
  if (!user) return;
  if (viewerUserId && viewerUserId === user.id) return;

  await withDbRetry(() =>
    prisma.profileView.create({ data: { userId: user.id } })
  );
}

export async function getProfileViewStats(userId: string) {
  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const week = await prisma.profileView.count({
    where: { userId, viewedAt: { gte: weekAgo } },
  });
  const month = await prisma.profileView.count({
    where: { userId, viewedAt: { gte: monthAgo } },
  });
  const all = await prisma.profileView.count({ where: { userId } });

  return { week, month, all };
}
