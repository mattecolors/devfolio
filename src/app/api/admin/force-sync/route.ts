import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import {
  startForceSyncAll,
  getForceSyncProgress,
} from "@/lib/force-sync-queue";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const [progress, runs] = await Promise.all([
    getForceSyncProgress(),
    prisma.forceSyncRun.findMany({
      orderBy: { startedAt: "desc" },
      take: 20,
    }),
  ]);

  return NextResponse.json({
    progress,
    runs: runs.map((r) => ({
      ...r,
      startedAt: r.startedAt.toISOString(),
      completedAt: r.completedAt?.toISOString() ?? null,
    })),
  });
}

export async function POST() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const progress = await startForceSyncAll(admin.user.id);
  return NextResponse.json({ success: true, progress });
}
