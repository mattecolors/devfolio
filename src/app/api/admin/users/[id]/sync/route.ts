import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, logAdminAction } from "@/lib/admin-auth";
import { syncGamesFromRoblox } from "@/lib/game-sync";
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
    const user = await prisma.user.findUnique({
      where: { id },
      select: { id: true, robloxId: true, robloxUsername: true },
    });

    if (!user) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const result = await syncGamesFromRoblox(
      user.id,
      user.robloxId,
      user.robloxUsername,
      { force: true }
    );

    await logAdminAction({
      action: "force_sync_user",
      adminId: admin.user.id,
      targetUserId: id,
      details: { totalGames: result.totalGames },
    });

    return NextResponse.json({ success: true, result });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Sync failed";
    console.error("[admin/users/[id]/sync]", message);
    return NextResponse.json({ error: message, detail: message }, { status: 500 });
  }
}
