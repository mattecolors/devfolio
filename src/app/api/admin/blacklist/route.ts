import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, logAdminAction } from "@/lib/admin-auth";
import {
  getGroupBlacklists,
  invalidateGroupBlacklistCache,
  parseRobloxGroupId,
  queueResyncForGroup,
} from "@/lib/group-blacklist";
import { fetchJsonWithRetry } from "@/lib/roblox-http";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const entries = await getGroupBlacklists();
  return NextResponse.json({ entries });
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = (await request.json()) as {
    groupId?: string;
    groupInput?: string;
    groupName?: string;
    mode?: "full_group" | "specific_roles";
    blockedRoleIds?: number[];
    reason?: string;
  };

  const groupId =
    body.groupId ?? (body.groupInput ? parseRobloxGroupId(body.groupInput) : null);

  if (!groupId) {
    return NextResponse.json({ error: "Invalid group ID or URL" }, { status: 400 });
  }

  if (!body.mode || !["full_group", "specific_roles"].includes(body.mode)) {
    return NextResponse.json({ error: "Invalid mode" }, { status: 400 });
  }

  let groupName = body.groupName?.trim() ?? "";
  if (!groupName) {
    try {
      const { data } = await fetchJsonWithRetry<{ name?: string }>(
        `https://groups.roblox.com/v1/groups/${groupId}`
      );
      groupName = data.name ?? `Group ${groupId}`;
    } catch {
      groupName = `Group ${groupId}`;
    }
  }

  const entry = await prisma.groupBlacklist.create({
    data: {
      groupId,
      groupName,
      mode: body.mode,
      blockedRoleIds: body.mode === "specific_roles" ? (body.blockedRoleIds ?? []) : [],
      reason: body.reason?.trim() ?? null,
      createdBy: admin.user.id,
    },
  });

  await invalidateGroupBlacklistCache();
  const queued = await queueResyncForGroup(groupId);

  await logAdminAction({
    action: "create_group_blacklist",
    adminId: admin.user.id,
    details: { groupId, mode: body.mode, queuedResyncs: queued },
  });

  return NextResponse.json({ success: true, entry, queuedResyncs: queued });
}
