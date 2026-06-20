import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, isUserBanned } from "@/lib/admin-auth";
import { adminRouteError } from "@/lib/admin-route-error";

export async function GET() {
  try {
    const admin = await requireAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    // Stagger queries to avoid exhausting the Supabase session pool (max ~15).
    const [totalUsers, totalGames, totalViews] = await Promise.all([
      prisma.user.count(),
      prisma.game.count(),
      prisma.profileView.count(),
    ]);

    const [syncsToday, bannedCount] = await Promise.all([
      prisma.syncLog.count({ where: { ranAt: { gte: todayStart } } }),
      prisma.user.count({
        where: {
          OR: [{ banPermanent: true }, { bannedUntil: { gt: new Date() } }],
          banReason: { not: null },
        },
      }),
    ]);

    const users = await prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      take: 10,
      select: {
        id: true,
        robloxUsername: true,
        slug: true,
        role: true,
        createdAt: true,
        bannedUntil: true,
        banPermanent: true,
        banReason: true,
      },
    });

    const flaggedRecent = await prisma.flaggedContentLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 15,
      include: {
        user: { select: { robloxUsername: true, slug: true } },
      },
    });

    const forceSyncRuns = await prisma.forceSyncRun.findMany({
      orderBy: { startedAt: "desc" },
      take: 10,
    });

    const blacklistedGroups = await prisma.groupBlacklist.count();

    return NextResponse.json({
      stats: {
        totalUsers,
        totalGames,
        totalViews,
        syncsToday,
        bannedCount,
        blacklistedGroups,
      },
      recentSignups: users.map((u) => ({
        id: u.id,
        robloxUsername: u.robloxUsername,
        slug: u.slug,
        role: u.role,
        createdAt: u.createdAt.toISOString(),
        bannedUntil: u.bannedUntil?.toISOString() ?? null,
        banPermanent: u.banPermanent,
        banReason: u.banReason,
        banned: isUserBanned(u),
      })),
      flaggedAttempts: flaggedRecent.map((f) => ({
        id: f.id,
        field: f.field,
        content: f.content.slice(0, 120),
        username: f.user.robloxUsername,
        slug: f.user.slug,
        createdAt: f.createdAt.toISOString(),
      })),
      forceSyncRuns: forceSyncRuns.map((r) => ({
        id: r.id,
        startedBy: r.startedBy,
        usersTotal: r.usersTotal,
        usersProcessed: r.usersProcessed,
        status: r.status,
        startedAt: r.startedAt.toISOString(),
        completedAt: r.completedAt?.toISOString() ?? null,
      })),
      actorRole: admin.user.role,
    });
  } catch (err) {
    return adminRouteError("overview", err);
  }
}
