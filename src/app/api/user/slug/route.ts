import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { isReservedProfileSlug } from "@/lib/profile-path";
import { rejectIfFlagged } from "@/lib/content-moderation";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const slug = searchParams.get("slug")?.trim().toLowerCase();

  if (!slug || !/^[a-z0-9_]{3,20}$/.test(slug) || isReservedProfileSlug(slug)) {
    return NextResponse.json({ available: false, error: "Invalid slug" });
  }

  const existing = await prisma.user.findFirst({
    where: { slug: { equals: slug, mode: "insensitive" } },
    select: { id: true },
  });

  const session = await auth();
  const isOwn =
    session?.user?.id &&
    existing &&
    (await prisma.user.findFirst({
      where: { id: session.user.id, slug: { equals: slug, mode: "insensitive" } },
    }));

  return NextResponse.json({
    available: !existing || !!isOwn,
    slug,
  });
}

export async function PATCH(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { slug } = (await request.json()) as { slug?: string };
  const trimmed = slug?.trim().toLowerCase();

  if (!trimmed || !/^[a-z0-9_]{3,20}$/.test(trimmed) || isReservedProfileSlug(trimmed)) {
    return NextResponse.json({ error: "Invalid slug" }, { status: 400 });
  }

  const taken = await prisma.user.findFirst({
    where: {
      slug: { equals: trimmed, mode: "insensitive" },
      NOT: { id: session.user.id },
    },
  });

  if (taken) {
    return NextResponse.json({ error: "Slug taken" }, { status: 409 });
  }

  const contentCheck = await rejectIfFlagged({
    userId: session.user.id,
    field: "slug",
    content: trimmed,
    slug: true,
  });
  if (!contentCheck.ok) {
    return NextResponse.json({ error: contentCheck.message }, { status: 400 });
  }

  await prisma.user.update({
    where: { id: session.user.id },
    data: { slug: trimmed },
  });

  return NextResponse.json({ success: true, slug: trimmed });
}
