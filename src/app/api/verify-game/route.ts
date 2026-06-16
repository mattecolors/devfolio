import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { verifyGameForUser } from "@/lib/game-verification";

interface VerifyBody {
  gameId?: string;
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { gameId } = (await request.json()) as VerifyBody;
  if (!gameId) {
    return NextResponse.json({ error: "Missing gameId" }, { status: 400 });
  }

  const game = await prisma.game.findFirst({
    where: { id: gameId, userId: session.user.id },
  });
  if (!game) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  try {
    const result = await verifyGameForUser(session.user.id, gameId);
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof Error && err.message === "ROBLOX_UNAVAILABLE") {
      return NextResponse.json(
        { error: "Roblox API unavailable" },
        { status: 503 }
      );
    }
    console.error("[verify-game]", err);
    return NextResponse.json({ error: "Verification failed" }, { status: 500 });
  }
}
