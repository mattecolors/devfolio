import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { syncGamesFromRoblox } from "@/lib/game-sync";
import { triggerPendingVerifications } from "@/lib/game-verification";

export const maxDuration = 300;

/** POST — normal sync (10 min cooldown). GET ?force=true&_t=... — debug bypass. */
export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const force = url.searchParams.get("force") === "true" || url.searchParams.has("_t");

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
  });

  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  try {
    const result = await syncGamesFromRoblox(
      user.id,
      user.robloxId,
      user.robloxUsername,
      { force }
    );
    return NextResponse.json(result, {
      headers: { "Cache-Control": "no-store, no-cache, must-revalidate" },
    });
  } catch (err) {
    if (err instanceof Error && err.message === "RATE_LIMITED") {
      return NextResponse.json(
        { error: "Sync available once every 10 minutes. Use ?force=true to bypass." },
        { status: 429 }
      );
    }
    console.error("[api/sync] GET failed:", err);
    const detail =
      err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json(
      {
        error: "Sync failed",
        detail: process.env.NODE_ENV === "development" ? detail : undefined,
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
  });

  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const url = new URL(request.url);
  const force = url.searchParams.get("force") === "true" || url.searchParams.has("_t");

  try {
    const result = await syncGamesFromRoblox(
      user.id,
      user.robloxId,
      user.robloxUsername,
      { force }
    );
    void triggerPendingVerifications(user.id);
    return NextResponse.json(result, {
      headers: { "Cache-Control": "no-store, no-cache, must-revalidate" },
    });
  } catch (err) {
    if (err instanceof Error && err.message === "RATE_LIMITED") {
      return NextResponse.json(
        { error: "Sync available once every 10 minutes" },
        { status: 429 }
      );
    }
    console.error("[api/sync] POST failed:", err);
    const detail =
      err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json(
      {
        error: "Sync failed",
        detail: process.env.NODE_ENV === "development" ? detail : undefined,
      },
      { status: 500 }
    );
  }
}
