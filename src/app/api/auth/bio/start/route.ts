import { NextResponse } from "next/server";
import { getUserByUsername } from "@/lib/roblox";
import { prisma } from "@/lib/prisma";

function generateCode(): string {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let suffix = "";
  for (let i = 0; i < 6; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `devfolio-verify-${suffix}`;
}

export async function POST(request: Request) {
  try {
    const { username } = (await request.json()) as { username?: string };
    const trimmed = username?.trim();

    if (!trimmed || !/^[a-zA-Z0-9_]{3,20}$/.test(trimmed)) {
      return NextResponse.json(
        { error: "Invalid username" },
        { status: 400 }
      );
    }

    const robloxUser = await getUserByUsername(trimmed);
    if (!robloxUser) {
      return NextResponse.json(
        { error: "Roblox user not found" },
        { status: 404 }
      );
    }

    const code = generateCode();
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

    await prisma.bioVerification.deleteMany({
      where: { robloxId: robloxUser.id.toString() },
    });

    await prisma.bioVerification.create({
      data: {
        robloxId: robloxUser.id.toString(),
        username: robloxUser.name,
        code,
        expiresAt,
      },
    });

    return NextResponse.json({
      code,
      username: robloxUser.name,
      expiresAt: expiresAt.toISOString(),
      instructions: `Paste "${code}" into your Roblox profile bio, then click Verify.`,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to start verification" },
      { status: 500 }
    );
  }
}
