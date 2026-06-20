import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { parseRobloxGroupId } from "@/lib/group-blacklist";
import { fetchJsonWithRetry } from "@/lib/roblox-http";

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = (await request.json()) as { groupInput?: string };
  const groupId = body.groupInput ? parseRobloxGroupId(body.groupInput) : null;

  if (!groupId) {
    return NextResponse.json({ error: "Invalid group ID or URL" }, { status: 400 });
  }

  try {
    const [groupRes, rolesRes] = await Promise.all([
      fetchJsonWithRetry<{ name?: string }>(
        `https://groups.roblox.com/v1/groups/${groupId}`
      ),
      fetchJsonWithRetry<{
        roles?: { id: number; name: string; rank: number }[];
      }>(`https://groups.roblox.com/v1/groups/${groupId}/roles`),
    ]);

    return NextResponse.json({
      groupId,
      groupName: groupRes.data.name ?? `Group ${groupId}`,
      roles: (rolesRes.data.roles ?? []).map((r) => ({
        id: r.id,
        name: r.name,
        rank: r.rank,
      })),
    });
  } catch (err) {
    console.error("[admin] fetch roles failed:", err);
    return NextResponse.json({ error: "Failed to fetch group roles" }, { status: 502 });
  }
}
