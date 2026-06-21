import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  getGroupBlacklists,
  filterGamesByFullGroupBlacklist,
} from "@/lib/group-blacklist";

const PER_PAGE = 12;

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get("page") ?? "1", 10));
    const sort = searchParams.get("sort") ?? "visits";
    const filter = searchParams.get("filter") ?? "all";
    const search = searchParams.get("search")?.trim().toLowerCase() ?? "";

    const where: {
      isPublic: boolean;
      OR?: {
        robloxUsername?: object;
        displayName?: object;
        tagline?: object;
        slug?: object;
      }[];
      games?: object;
    } = { isPublic: true };

    if (search) {
      where.OR = [
        { robloxUsername: { contains: search, mode: "insensitive" } },
        { displayName: { contains: search, mode: "insensitive" } },
        { tagline: { contains: search, mode: "insensitive" } },
        { slug: { contains: search, mode: "insensitive" } },
      ];
    }

    if (filter === "verified") {
      where.games = { some: { verificationStatus: "verified" } };
    } else if (filter === "group") {
      where.games = { some: { isGroupGame: true } };
    } else if (filter === "active") {
      where.games = { some: { concurrent: { gt: 0 } } };
    }

    const users = await prisma.user.findMany({
      where,
      include: {
        games: {
          where: { isVisible: true },
          orderBy: { visits: "desc" },
        },
        _count: { select: { games: { where: { isVisible: true } } } },
      },
      take: 500,
    });

    const blacklists = await getGroupBlacklists();

    const enriched = users.map((u) => {
      const allGames = filterGamesByFullGroupBlacklist(u.games, blacklists);
      const totalVisits = allGames.reduce((s, g) => s + Number(g.visits), 0);
      const topGame = allGames[0];
      const hasVerified = allGames.some(
        (g) => g.verificationStatus === "verified"
      );
      return {
        slug: u.slug,
        username: u.robloxUsername,
        displayName: u.displayName,
        avatarUrl: u.avatarUrl,
        tagline: u.tagline,
        totalVisits,
        gameCount: allGames.length,
        topGameThumb: topGame?.thumbnailUrl ?? null,
        topGameTitle: topGame?.title ?? null,
        hasVerified,
        isRegistered: true,
        createdAt: u.createdAt.toISOString(),
        updatedAt: u.updatedAt.toISOString(),
      };
    });

    let sorted = [...enriched];
    switch (sort) {
      case "games":
        sorted.sort((a, b) => b.gameCount - a.gameCount);
        break;
      case "joined":
        sorted.sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        break;
      case "active":
        sorted.sort(
          (a, b) =>
            new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
        );
        break;
      default:
        sorted.sort((a, b) => b.totalVisits - a.totalVisits);
    }

    const total = sorted.length;
    const start = (page - 1) * PER_PAGE;
    const paged = sorted.slice(start, start + PER_PAGE);

    return NextResponse.json({
      profiles: paged,
      pagination: {
        page,
        perPage: PER_PAGE,
        total,
        totalPages: Math.max(1, Math.ceil(total / PER_PAGE)),
        from: total === 0 ? 0 : start + 1,
        to: Math.min(start + PER_PAGE, total),
      },
    });
  } catch (err) {
    console.error("[explore]", err);
    return NextResponse.json(
      { error: "Failed to load profiles" },
      { status: 500 }
    );
  }
}
