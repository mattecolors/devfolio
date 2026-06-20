import { syncGamesFromRoblox } from "@/lib/game-sync";

type SyncJob = {
  userId: string;
  robloxId: string;
  robloxUsername: string;
};

const queue: SyncJob[] = [];
const queuedIds = new Set<string>();
let processorRunning = false;

const BATCH_DELAY_MS = 2500;

/** Enqueue users for sequential background resync (single worker, deduped). */
export function enqueueUserResyncs(users: SyncJob[]): number {
  let added = 0;
  for (const user of users) {
    if (queuedIds.has(user.userId)) continue;
    queuedIds.add(user.userId);
    queue.push(user);
    added += 1;
  }
  void runProcessor();
  return added;
}

async function runProcessor() {
  if (processorRunning) return;
  processorRunning = true;

  try {
    while (queue.length > 0) {
      const job = queue.shift()!;
      queuedIds.delete(job.userId);
      try {
        await syncGamesFromRoblox(job.userId, job.robloxId, job.robloxUsername, {
          force: true,
        });
      } catch (err) {
        console.error(`[throttled-resync] failed userId=${job.userId}:`, err);
      }
      if (queue.length > 0) {
        await new Promise((r) => setTimeout(r, BATCH_DELAY_MS));
      }
    }
  } finally {
    processorRunning = false;
    if (queue.length > 0) void runProcessor();
  }
}
