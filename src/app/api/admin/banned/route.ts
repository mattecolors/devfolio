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

    const users = await prisma.user.findMany({
      where: {
        OR: [{ banPermanent: true }, { bannedUntil: { gt: new Date() } }],
        banReason: { not: null },
      },
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        robloxUsername: true,
        slug: true,
        role: true,
        banReason: true,
        bannedUntil: true,
        banPermanent: true,
        bannedBy: true,
      },
    });

    const bannerIds = [...new Set(users.map((u) => u.bannedBy).filter(Boolean))] as string[];
    const banners = bannerIds.length
      ? await prisma.user.findMany({
          where: { id: { in: bannerIds } },
          select: { id: true, robloxUsername: true },
        })
      : [];
    const bannerMap = new Map(banners.map((b) => [b.id, b.robloxUsername]));

    return NextResponse.json({
      users: users
        .filter((u) => isUserBanned(u))
        .map((u) => ({
          ...u,
          bannedUntil: u.bannedUntil?.toISOString() ?? null,
          bannedByUsername: u.bannedBy ? bannerMap.get(u.bannedBy) ?? null : null,
        })),
    });
  } catch (err) {
    return adminRouteError("banned", err);
  }
}
