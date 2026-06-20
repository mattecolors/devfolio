import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import {
  normalizeSocialLinks,
  validateManualSocialLink,
  SOCIAL_PLATFORMS,
} from "@/lib/social-links";
import { rejectIfFlagged } from "@/lib/content-moderation";
import type { SocialPlatformId } from "@/types";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { socialLinks: true },
  });

  if (!user) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({
    links: normalizeSocialLinks(user.socialLinks as Record<string, unknown>),
    platforms: SOCIAL_PLATFORMS.map((p) => p.id),
  });
}

export async function PATCH(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as {
    platform?: SocialPlatformId;
    value?: string;
    disconnect?: boolean;
  };

  const platform = body.platform;
  if (!platform || !SOCIAL_PLATFORMS.some((p) => p.id === platform)) {
    return NextResponse.json({ error: "Invalid platform" }, { status: 400 });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { socialLinks: true },
  });
  if (!user) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const current =
    typeof user.socialLinks === "object" && user.socialLinks
      ? { ...(user.socialLinks as Record<string, unknown>) }
      : {};

  if (body.disconnect) {
    delete current[platform];
  } else {
    const value = body.value?.trim() ?? "";
    const validated = validateManualSocialLink(platform, value);
    if (!validated.ok) {
      return NextResponse.json({ error: validated.error }, { status: 400 });
    }
    if (validated.connection.username) {
      const check = await rejectIfFlagged({
        userId: session.user.id,
        field: `social.${platform}.username`,
        content: validated.connection.username,
      });
      if (!check.ok) {
        return NextResponse.json({ error: check.message }, { status: 400 });
      }
    }
    current[platform] = validated.connection;
  }

  await prisma.user.update({
    where: { id: session.user.id },
    data: { socialLinks: current as Prisma.InputJsonValue },
  });

  return NextResponse.json({
    success: true,
    links: normalizeSocialLinks(current),
  });
}
