import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import {
  syncGamesFromRoblox,
  addGameByPlaceId,
  serializeGame,
} from "@/lib/game-sync";
import { verifyGameForUser } from "@/lib/game-verification";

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

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as { placeId?: string };
  const placeId = body.placeId?.trim();

  if (!placeId || !/^\d+$/.test(placeId)) {
    return NextResponse.json({ error: "Invalid place ID" }, { status: 400 });
  }

  try {
    const result = await addGameByPlaceId(session.user.id, placeId);
    void verifyGameForUser(session.user.id, result.gameId).catch(console.error);
    return NextResponse.json({ success: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "FAILED";
    const status =
      message === "ALREADY_EXISTS"
        ? 409
        : message === "PLACE_NOT_FOUND" || message === "GAME_NOT_FOUND"
          ? 404
          : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
