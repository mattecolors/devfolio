import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, logAdminAction } from "@/lib/admin-auth";
import { adminRouteError } from "@/lib/admin-route-error";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;

    await prisma.user.update({
      where: { id },
      data: {
        bannedUntil: null,
        banPermanent: false,
        banReason: null,
        bannedBy: null,
      },
    });

    await logAdminAction({
      action: "unban_user",
      adminId: admin.user.id,
      targetUserId: id,
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    return adminRouteError("users/[id]/unban", err);
  }
}
