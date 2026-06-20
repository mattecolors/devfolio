import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import {
  startForceSyncAll,
  getForceSyncProgress,
} from "@/lib/force-sync-queue";
import { prisma } from "@/lib/prisma";
import { adminRouteError } from "@/lib/admin-route-error";

export async function GET() {
  try {
    const admin = await requireAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const progress = await getForceSyncProgress();
    const runs = await prisma.forceSyncRun.findMany({
      orderBy: { startedAt: "desc" },
      take: 20,
    });

    return NextResponse.json({
      progress,
      runs: runs.map((r) => ({
        ...r,
        startedAt: r.startedAt.toISOString(),
        completedAt: r.completedAt?.toISOString() ?? null,
      })),
    });
  } catch (err) {
    return adminRouteError("force-sync", err);
  }
}

export async function POST() {
  try {
    const admin = await requireAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const progress = await startForceSyncAll(admin.user.id);
    return NextResponse.json({ success: true, progress });
  } catch (err) {
    return adminRouteError("force-sync", err);
  }
}
