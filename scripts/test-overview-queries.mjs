import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const queries = [
    ["user.count", () => prisma.user.count()],
    ["game.count", () => prisma.game.count()],
    ["profileView.count", () => prisma.profileView.count()],
    ["syncLog.count", () => prisma.syncLog.count({ where: { ranAt: { gte: todayStart } } })],
    ["user.findMany recent", () => prisma.user.findMany({ orderBy: { createdAt: "desc" }, take: 10 })],
    ["flaggedContentLog", () => prisma.flaggedContentLog.findMany({ take: 5, include: { user: true } })],
    ["forceSyncRun", () => prisma.forceSyncRun.findMany({ take: 5 })],
    ["groupBlacklist", () => prisma.groupBlacklist.findMany({ take: 5 })],
    ["bannedCount", () => prisma.user.count({ where: { OR: [{ banPermanent: true }, { bannedUntil: { gt: new Date() } }], banReason: { not: null } } })],
  ];

  for (const [name, fn] of queries) {
    try {
      const result = await fn();
      console.log(`OK ${name}:`, Array.isArray(result) ? `array(${result.length})` : result);
    } catch (err) {
      console.error(`FAIL ${name}:`, err);
    }
  }
}

main().finally(() => prisma.$disconnect());
