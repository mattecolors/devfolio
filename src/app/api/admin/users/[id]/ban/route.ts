import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  requireAdmin,
  canModeratorActOnTarget,
  logAdminAction,
} from "@/lib/admin-auth";
import { adminRouteError } from "@/lib/admin-route-error";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;
    const body = (await request.json()) as {
      duration?: "1d" | "7d" | "30d" | "permanent" | "custom";
      customDate?: string;
      reason?: string;
    };

    const reason = body.reason?.trim();
    if (!reason) {
      return NextResponse.json({ error: "Ban reason is required" }, { status: 400 });
    }

    const target = await prisma.user.findUnique({
      where: { id },
      select: { id: true, role: true, robloxUsername: true },
    });

    if (!target) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    if (!canModeratorActOnTarget(admin.user.role, target.role)) {
      return NextResponse.json(
        { error: "You cannot ban this user" },
        { status: 403 }
      );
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
        return NextResponse.json({ error: "Invalid duration" }, { status: 400 });
    }

    await prisma.user.update({
      where: { id },
      data: {
        bannedUntil,
        banPermanent,
        banReason: reason,
        bannedBy: admin.user.id,
      },
    });

    await logAdminAction({
      action: "ban_user",
      adminId: admin.user.id,
      targetUserId: id,
      details: { duration: body.duration, reason, banPermanent, bannedUntil },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    return adminRouteError("users/[id]/ban", err);
  }
}
