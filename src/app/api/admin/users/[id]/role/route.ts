import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  requireAdmin,
  canModeratorActOnTarget,
  logAdminAction,
  isOwnerRole,
} from "@/lib/admin-auth";
import { adminRouteError } from "@/lib/admin-route-error";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin("owner");
    if (!admin) {
      return NextResponse.json({ error: "Owner only" }, { status: 403 });
    }

    const { id } = await params;
    const body = (await request.json()) as { role?: "user" | "moderator" };

    if (!body.role || !["user", "moderator"].includes(body.role)) {
      return NextResponse.json({ error: "Invalid role" }, { status: 400 });
    }

    const target = await prisma.user.findUnique({
      where: { id },
      select: { id: true, role: true },
    });

    if (!target) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    if (isOwnerRole(target.role)) {
      return NextResponse.json({ error: "Cannot change owner role" }, { status: 403 });
    }

    if (!canModeratorActOnTarget("owner", target.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await prisma.user.update({
      where: { id },
      data: { role: body.role },
    });

    await logAdminAction({
      action: "change_role",
      adminId: admin.user.id,
      targetUserId: id,
      details: { role: body.role },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    return adminRouteError("users/[id]/role", err);
  }
}
