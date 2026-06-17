import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { serializeGame } from "@/lib/game-sync";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const games = await prisma.game.findMany({
    where: { userId: session.user.id },
    orderBy: { sortOrder: "asc" },
  });

  return NextResponse.json({
    games: games.map(serializeGame),
  });
}

export async function POST() {
  return NextResponse.json(
    { error: "Games can only be added via Sync from Roblox" },
    { status: 403 }
  );
}
