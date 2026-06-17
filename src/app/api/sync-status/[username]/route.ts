import { NextResponse } from "next/server";
import { getSyncProgress, lookupRobloxUsername } from "@/lib/roblox";

export const maxDuration = 30;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ username: string }> }
) {
  const { username } = await params;

  if (!username || !/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
    return NextResponse.json({ error: "Invalid username" }, { status: 400 });
  }

  const lookup = await lookupRobloxUsername(username);
  if (lookup.status !== "found") {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const progress = await getSyncProgress(lookup.user.id);

  return NextResponse.json(
    progress ?? {
      phase: "loading_solo",
      soloGamesLoaded: 0,
      groupsTotal: 0,
      groupsProcessed: 0,
      gamesFoundSoFar: 0,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
