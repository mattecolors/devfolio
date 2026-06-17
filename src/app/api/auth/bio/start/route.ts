import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { getUserByUsername } from "@/lib/roblox";
import { prisma } from "@/lib/prisma";
import { getAppUrl } from "@/lib/app-url";

function generateCode(): string {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let suffix = "";
  for (let i = 0; i < 6; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `devfolio-verify-${suffix}`;
}

function describeError(err: unknown): string {
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2021") {
      return "BioVerification table is missing — run prisma db push";
    }
    return `Database error (${err.code})`;
  }
  if (err instanceof Prisma.PrismaClientInitializationError) {
    return "Database connection failed — check DATABASE_URL";
  }
  if (err instanceof Error) {
    return err.message;
  }
  return "Unknown error";
}

export async function POST(request: Request) {
  const host = request.headers.get("host");
  const origin = request.headers.get("origin");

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
  } catch (err) {
    const detail = describeError(err);
    console.error("[bio/start] Failed to start verification:", {
      error: err,
      detail,
      host,
      origin,
      appUrl: process.env.NEXT_PUBLIC_APP_URL ?? getAppUrl(),
      authUrl: process.env.AUTH_URL,
      hasAuthSecret: Boolean(process.env.AUTH_SECRET),
      hasDatabaseUrl: Boolean(process.env.DATABASE_URL),
    });

    return NextResponse.json(
      {
        error: "Failed to start verification",
        detail,
      },
      { status: 500 }
    );
  }
}
