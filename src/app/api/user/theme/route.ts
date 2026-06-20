import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { DEFAULT_THEME } from "@/types";
import {
  rejectIfFlagged,
  validateThemeContent,
} from "@/lib/content-moderation";

export async function PATCH(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
  });
  if (!user) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (body.bio !== undefined) {
    const check = await rejectIfFlagged({
      userId: session.user.id,
      field: "bio",
      content: String(body.bio),
    });
    if (!check.ok) {
      return NextResponse.json({ error: check.message }, { status: 400 });
    }
  }

  if (body.tagline !== undefined) {
    const check = await rejectIfFlagged({
      userId: session.user.id,
      field: "tagline",
      content: String(body.tagline),
    });
    if (!check.ok) {
      return NextResponse.json({ error: check.message }, { status: 400 });
    }
  }

  const themePayload = body.theme ?? {};
  const themeCheck = validateThemeContent({
    bio: body.bio ?? themePayload.bio,
    tagline: body.tagline ?? themePayload.tagline,
    customSections: themePayload.customSections,
  });
  if (!themeCheck.ok) {
    await prisma.flaggedContentLog.create({
      data: {
        userId: session.user.id,
        field: themeCheck.field,
        content: JSON.stringify(themePayload).slice(0, 2000),
      },
    });
    return NextResponse.json({ error: themeCheck.message }, { status: 400 });
  }

  const currentTheme =
    typeof user.theme === "object" && user.theme
      ? { ...DEFAULT_THEME, ...(user.theme as object) }
      : DEFAULT_THEME;

  const updatedTheme = {
    ...currentTheme,
    ...(body.theme ?? {}),
    ...(body.layout ? { layout: body.layout } : {}),
    ...(body.accentColor ? { accentColor: body.accentColor } : {}),
    ...(body.accentPreset ? { accentPreset: body.accentPreset } : {}),
    ...(body.preset ? { preset: body.preset, accentPreset: body.preset } : {}),
    ...(body.bgColor ? { bgColor: body.bgColor } : {}),
    ...(body.cardStyle ? { cardStyle: body.cardStyle } : {}),
    ...(body.fontPair ? { fontPair: body.fontPair } : {}),
    ...(body.showConcurrent !== undefined
      ? { showConcurrent: body.showConcurrent }
      : {}),
    ...(body.showLikeRatio !== undefined
      ? { showLikeRatio: body.showLikeRatio }
      : {}),
    ...(body.includeGroupGames !== undefined
      ? { includeGroupGames: body.includeGroupGames }
      : {}),
  };

  await prisma.user.update({
    where: { id: session.user.id },
    data: {
      theme: updatedTheme,
      ...(body.bio !== undefined ? { bio: body.bio.slice(0, 280) } : {}),
      ...(body.tagline !== undefined
        ? { tagline: body.tagline.slice(0, 80) }
        : {}),
      ...(body.socialLinks ? { socialLinks: body.socialLinks } : {}),
      ...(body.isPublic !== undefined ? { isPublic: body.isPublic } : {}),
    },
  });

  return NextResponse.json({ success: true, theme: updatedTheme });
}
