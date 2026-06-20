import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, isUserBanned } from "@/lib/admin-auth";
import { adminRouteError } from "@/lib/admin-route-error";

export async function GET(request: Request) {
  try {
    const admin = await requireAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim() ?? "";
    const filter = searchParams.get("filter") ?? "all";
    const page = Math.max(1, parseInt(searchParams.get("page") ?? "1", 10));
    const pageSize = 20;

    const and: Record<string, unknown>[] = [];

    if (q) {
      and.push({
        OR: [
          { robloxUsername: { contains: q, mode: "insensitive" } },
          { slug: { contains: q, mode: "insensitive" } },
        ],
      });
    }

    if (filter === "banned") {
      and.push({
        OR: [{ banPermanent: true }, { bannedUntil: { gt: new Date() } }],
        banReason: { not: null },
      });
    } else if (filter === "moderators") {
      and.push({ role: { in: ["moderator", "owner"] } });
    }

    const where = and.length > 0 ? { AND: and } : {};

    const [total, users] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: {
          id: true,
          robloxUsername: true,
          slug: true,
          role: true,
          createdAt: true,
          lastSyncedAt: true,
          bannedUntil: true,
          banPermanent: true,
          banReason: true,
          bannedBy: true,
          lastKnownIp: true,
        },
      }),
    ]);

    return NextResponse.json({
      users: users.map((u) => ({
        ...u,
        createdAt: u.createdAt.toISOString(),
        lastSyncedAt: u.lastSyncedAt?.toISOString() ?? null,
        bannedUntil: u.bannedUntil?.toISOString() ?? null,
        banned: isUserBanned(u),
      })),
      pagination: { page, pageSize, total, pages: Math.ceil(total / pageSize) },
      actorRole: admin.user.role,
    });
  } catch (err) {
    return adminRouteError("users", err);
  }
}
