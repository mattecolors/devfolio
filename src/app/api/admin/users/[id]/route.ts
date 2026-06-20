import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, isUserBanned } from "@/lib/admin-auth";
import { serializeGame } from "@/lib/game-sync";
import { adminRouteError } from "@/lib/admin-route-error";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;
    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        robloxUsername: true,
        slug: true,
        role: true,
        bio: true,
        createdAt: true,
        lastSyncedAt: true,
        bannedUntil: true,
        banPermanent: true,
        banReason: true,
        bannedBy: true,
        lastKnownIp: true,
        robloxId: true,
      },
    });

    if (!user) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const games = await prisma.game.findMany({
      where: { userId: id },
      orderBy: { sortOrder: "asc" },
    });

    let bannedByUsername: string | null = null;
    if (user.bannedBy) {
      const banner = await prisma.user.findUnique({
        where: { id: user.bannedBy },
        select: { robloxUsername: true },
      });
      bannedByUsername = banner?.robloxUsername ?? null;
    }

    return NextResponse.json({
      user: {
        ...user,
        createdAt: user.createdAt.toISOString(),
        lastSyncedAt: user.lastSyncedAt?.toISOString() ?? null,
        bannedUntil: user.bannedUntil?.toISOString() ?? null,
        banned: isUserBanned(user),
        bannedByUsername,
      },
      games: games.map(serializeGame),
      actorRole: admin.user.role,
    });
  } catch (err) {
    return adminRouteError("users/[id]", err);
  }
}
