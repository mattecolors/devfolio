import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

interface RouteProps {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, { params }: RouteProps) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const body = (await request.json()) as { isVisible?: boolean };

  const game = await prisma.game.findFirst({
    where: { id, userId: session.user.id },
  });

  if (!game) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const updated = await prisma.game.update({
    where: { id },
    data: {
      ...(typeof body.isVisible === "boolean"
        ? { isVisible: body.isVisible }
        : {}),
    },
  });

  return NextResponse.json({ id: updated.id, isVisible: updated.isVisible });
}

export async function DELETE(_request: Request, { params }: RouteProps) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  const game = await prisma.game.findFirst({
    where: { id, userId: session.user.id },
  });

  if (!game) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  await prisma.game.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
