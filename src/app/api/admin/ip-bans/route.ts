import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, logAdminAction } from "@/lib/admin-auth";
import { adminRouteError } from "@/lib/admin-route-error";

export async function GET() {
  try {
    const admin = await requireAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const bans = await prisma.ipBan.findMany({
      orderBy: { createdAt: "desc" },
    });

    const creatorIds = [...new Set(bans.map((b) => b.createdBy))];
    const creators = creatorIds.length
      ? await prisma.user.findMany({
          where: { id: { in: creatorIds } },
          select: { id: true, robloxUsername: true },
        })
      : [];
    const creatorMap = new Map(creators.map((c) => [c.id, c.robloxUsername]));

    return NextResponse.json({
      bans: bans.map((b) => ({
        ...b,
        createdAt: b.createdAt.toISOString(),
        bannedUntil: b.bannedUntil?.toISOString() ?? null,
        createdByUsername: creatorMap.get(b.createdBy) ?? null,
        active:
          b.banPermanent ||
          (b.bannedUntil !== null && b.bannedUntil > new Date()),
      })),
    });
  } catch (err) {
    return adminRouteError("ip-bans", err);
  }
}

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = (await request.json()) as {
      ip?: string;
      reason?: string;
      duration?: "1d" | "7d" | "30d" | "permanent" | "custom";
      customDate?: string;
    };

    const ip = body.ip?.trim();
    const reason = body.reason?.trim();

    if (!ip || !reason) {
      return NextResponse.json({ error: "IP and reason required" }, { status: 400 });
    }

    let bannedUntil: Date | null = null;
    let banPermanent = false;

    switch (body.duration) {
      case "1d":
        bannedUntil = new Date(Date.now() + 24 * 60 * 60 * 1000);
        break;
      case "7d":
        bannedUntil = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
        break;
      case "30d":
        bannedUntil = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
        break;
      case "permanent":
        banPermanent = true;
        break;
      case "custom":
        if (!body.customDate) {
          return NextResponse.json({ error: "Custom date required" }, { status: 400 });
        }
        bannedUntil = new Date(body.customDate);
        break;
      default:
        bannedUntil = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    }

    const ban = await prisma.ipBan.upsert({
      where: { ip },
      create: {
        ip,
        reason,
        bannedUntil,
        banPermanent,
        createdBy: admin.user.id,
      },
      update: {
        reason,
        bannedUntil,
        banPermanent,
        createdBy: admin.user.id,
      },
    });

    await logAdminAction({
      action: "ip_ban",
      adminId: admin.user.id,
      details: { ip, reason, banPermanent, bannedUntil },
    });

    return NextResponse.json({ success: true, ban });
  } catch (err) {
    return adminRouteError("ip-bans", err);
  }
}

export async function DELETE(request: Request) {
  try {
    const admin = await requireAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const ip = searchParams.get("ip")?.trim();
    if (!ip) {
      return NextResponse.json({ error: "IP required" }, { status: 400 });
    }

    await prisma.ipBan.delete({ where: { ip } }).catch(() => null);

    await logAdminAction({
      action: "ip_unban",
      adminId: admin.user.id,
      details: { ip },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    return adminRouteError("ip-bans", err);
  }
}
