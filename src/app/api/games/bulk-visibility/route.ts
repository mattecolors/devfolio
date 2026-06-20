import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { isUserBanned } from "@/lib/admin-auth";

export async function PATCH(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as {
    updates?: { id: string; isVisible: boolean }[];
  };

  if (!body.updates?.length) {
    return NextResponse.json({ error: "No updates" }, { status: 400 });
  }

  await prisma.$transaction(
    body.updates.map((u) =>
      prisma.game.updateMany({
        where: { id: u.id, userId: session.user!.id },
        data: { isVisible: u.isVisible },
      })
    )
  );

  return NextResponse.json({ success: true });
}
