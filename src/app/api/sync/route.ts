import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { syncGamesFromRoblox } from "@/lib/game-sync";
import { triggerPendingVerifications } from "@/lib/game-verification";

export const maxDuration = 60;

export async function POST() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
  });

  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  try {
    const result = await syncGamesFromRoblox(
      user.id,
      user.robloxId,
      user.robloxUsername
    );
    void triggerPendingVerifications(user.id);
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof Error && err.message === "RATE_LIMITED") {
      return NextResponse.json(
        { error: "Sync available once every 10 minutes" },
        { status: 429 }
      );
    }
    return NextResponse.json({ error: "Sync failed" }, { status: 500 });
  }
}
