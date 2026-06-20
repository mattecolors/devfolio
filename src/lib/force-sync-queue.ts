import { prisma } from "@/lib/prisma";
import { cacheGet, cacheSet } from "@/lib/cache";
import { syncGamesFromRoblox } from "@/lib/game-sync";

const FORCE_SYNC_PROGRESS_KEY = "force-sync:progress";
const BATCH_DELAY_MS = 2500;

export interface ForceSyncProgress {
  runId: string;
  usersTotal: number;
  usersProcessed: number;
  status: "running" | "completed" | "failed";
}

export async function getForceSyncProgress(): Promise<ForceSyncProgress | null> {
  return cacheGet<ForceSyncProgress>(FORCE_SYNC_PROGRESS_KEY);
}

export async function startForceSyncAll(startedBy: string): Promise<ForceSyncProgress> {
  const running = await getForceSyncProgress();
  if (running?.status === "running") {
    return running;
  }

  const users = await prisma.user.findMany({
    select: { id: true, robloxId: true, robloxUsername: true },
    orderBy: { createdAt: "asc" },
  });

  const run = await prisma.forceSyncRun.create({
    data: {
      startedBy,
      usersTotal: users.length,
      usersProcessed: 0,
      status: "running",
    },
  });

  const progress: ForceSyncProgress = {
    runId: run.id,
    usersTotal: users.length,
    usersProcessed: 0,
    status: "running",
  };

  await cacheSet(FORCE_SYNC_PROGRESS_KEY, progress, 3600);

  void processForceSync(run.id, users);

  return progress;
}

async function processForceSync(
  runId: string,
  users: { id: string; robloxId: string; robloxUsername: string }[]
) {
  let processed = 0;

  try {
    for (const user of users) {
      try {
        await syncGamesFromRoblox(user.id, user.robloxId, user.robloxUsername, {
          force: true,
        });
      } catch (err) {
        console.error(`[force-sync] failed userId=${user.id}:`, err);
      }

      processed += 1;
      const progress: ForceSyncProgress = {
        runId,
        usersTotal: users.length,
        usersProcessed: processed,
        status: processed >= users.length ? "completed" : "running",
      };
      await cacheSet(FORCE_SYNC_PROGRESS_KEY, progress, 3600);

      await prisma.forceSyncRun.update({
        where: { id: runId },
        data: { usersProcessed: processed },
      });

      if (processed < users.length) {
        await new Promise((r) => setTimeout(r, BATCH_DELAY_MS));
      }
    }

    await prisma.forceSyncRun.update({
      where: { id: runId },
      data: { status: "completed", completedAt: new Date(), usersProcessed: processed },
    });

    await cacheSet(
      FORCE_SYNC_PROGRESS_KEY,
      {
        runId,
        usersTotal: users.length,
        usersProcessed: processed,
        status: "completed",
      } satisfies ForceSyncProgress,
      3600
    );
  } catch (err) {
    console.error("[force-sync] run failed:", err);
    await prisma.forceSyncRun.update({
      where: { id: runId },
      data: { status: "failed", completedAt: new Date(), usersProcessed: processed },
    });
    await cacheSet(
      FORCE_SYNC_PROGRESS_KEY,
      {
        runId,
        usersTotal: users.length,
        usersProcessed: processed,
        status: "failed",
      } satisfies ForceSyncProgress,
      3600
    );
  }
}
