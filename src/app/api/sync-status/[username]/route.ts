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
      status: "syncing",
      membershipsTotal: 0,
      membershipsVerified: 0,
      qualifyingGroupsTotal: 0,
      groupsFetched: 0,
      gamesFound: 0,
      updatedAt: new Date().toISOString(),
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
