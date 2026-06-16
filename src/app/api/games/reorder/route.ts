import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function PUT(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as { orderedIds?: string[] };
  const orderedIds = body.orderedIds;

  if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
    return NextResponse.json({ error: "Invalid order" }, { status: 400 });
  }

  const games = await prisma.game.findMany({
    where: { userId: session.user.id },
    select: { id: true },
  });

  const owned = new Set(games.map((g) => g.id));
  if (!orderedIds.every((id) => owned.has(id))) {
    return NextResponse.json({ error: "Invalid game IDs" }, { status: 400 });
  }

  await prisma.$transaction(
    orderedIds.map((id, index) =>
      prisma.game.update({
        where: { id },
        data: { sortOrder: index },
      })
    )
  );

  return NextResponse.json({ success: true });
}
