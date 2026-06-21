import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, logAdminAction } from "@/lib/admin-auth";
import {
  invalidateGroupBlacklistCache,
  applyGroupBlacklistEffects,
  queueResyncForGroup,
} from "@/lib/group-blacklist";
import { adminRouteError } from "@/lib/admin-route-error";

export async function PATCH(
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
      mode?: "full_group" | "specific_roles";
      blockedRoleIds?: number[];
      reason?: string;
    };

    const existing = await prisma.groupBlacklist.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    await prisma.groupBlacklist.update({
      where: { id },
      data: {
        ...(body.mode ? { mode: body.mode } : {}),
        ...(body.blockedRoleIds !== undefined
          ? { blockedRoleIds: body.blockedRoleIds }
          : {}),
        ...(body.reason !== undefined ? { reason: body.reason } : {}),
      },
    });

    await invalidateGroupBlacklistCache();
    const mode = (body.mode ?? existing.mode) as "full_group" | "specific_roles";
    const { purged, queuedResyncs } = await applyGroupBlacklistEffects(
      existing.groupId,
      mode
    );

    await logAdminAction({
      action: "edit_group_blacklist",
      adminId: admin.user.id,
      details: { id, groupId: existing.groupId, queuedResyncs, purged },
    });

    return NextResponse.json({ success: true, queuedResyncs, purged });
  } catch (err) {
    return adminRouteError("blacklist/[id]", err);
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;
    const existing = await prisma.groupBlacklist.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    await prisma.groupBlacklist.delete({ where: { id } });
    await invalidateGroupBlacklistCache();
    const queued = await queueResyncForGroup(existing.groupId);

    await logAdminAction({
      action: "remove_group_blacklist",
      adminId: admin.user.id,
      details: { id, groupId: existing.groupId, queuedResyncs: queued },
    });

    return NextResponse.json({ success: true, queuedResyncs: queued });
  } catch (err) {
    return adminRouteError("blacklist/[id]", err);
  }
}
