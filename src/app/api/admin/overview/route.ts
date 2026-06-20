import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, isUserBanned } from "@/lib/admin-auth";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const [
    totalUsers,
    totalGames,
    totalViews,
    syncsToday,
    users,
    flaggedRecent,
    forceSyncRuns,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.game.count(),
    prisma.profileView.count(),
    prisma.syncLog.count({ where: { ranAt: { gte: todayStart } } }),
    prisma.user.findMany({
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
    }),
    prisma.flaggedContentLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 15,
      include: {
        user: { select: { robloxUsername: true, slug: true } },
      },
    }),
    prisma.forceSyncRun.findMany({
      orderBy: { startedAt: "desc" },
      take: 10,
    }),
  ]);

  const bannedCount = await prisma.user.count({
    where: {
      OR: [
        { banPermanent: true },
        { bannedUntil: { gt: new Date() } },
      ],
      banReason: { not: null },
    },
  });

  return NextResponse.json({
    stats: {
      totalUsers,
      totalGames,
      totalViews,
      syncsToday,
      bannedCount,
    },
    recentSignups: users.map((u) => ({
      ...u,
      createdAt: u.createdAt.toISOString(),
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
      ...r,
      startedAt: r.startedAt.toISOString(),
      completedAt: r.completedAt?.toISOString() ?? null,
    })),
    actorRole: admin.user.role,
  });
}
