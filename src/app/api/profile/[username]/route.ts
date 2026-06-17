import { NextResponse } from "next/server";
import {
  buildPortfolioProfile,
  getUserByUsername,
  invalidateUserGameCache,
} from "@/lib/roblox";

export const maxDuration = 60;

export async function GET(
  request: Request,
  { params }: { params: Promise<{ username: string }> }
) {
  const { username } = await params;
  const url = new URL(request.url);
  const refresh = url.searchParams.get("refresh") === "true";
  const nocache =
    refresh ||
    url.searchParams.get("nocache") === "true" ||
    url.searchParams.has("_t");

  if (!username || !/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
    return NextResponse.json(
      { error: "Invalid username format" },
      { status: 400 }
    );
  }

  try {
    if (nocache) {
      const user = await getUserByUsername(username);
      if (user) {
        await invalidateUserGameCache(user.id, username);
      }
    }

    const profile = await buildPortfolioProfile(username, undefined, {
      skipCache: nocache,
    });

    if (!profile) {
      console.error(`[api/profile] user not found: ${username}`);
      return NextResponse.json(
        { error: "Roblox user not found" },
        { status: 404 }
      );
    }

    console.log(
      `[api/profile] ${username}: ${profile.games.length} games, cached=${profile.cached}, nocache=${nocache}`
    );
    console.log(
      "FINAL GAME COUNT:",
      profile.games.length,
      "FINAL VISIT SUM:",
      profile.games.reduce((sum, g) => sum + Number(g.visits), 0)
    );

    return NextResponse.json(profile, {
      headers: {
        "Cache-Control": nocache
          ? "no-store, no-cache, must-revalidate"
          : "public, s-maxage=1800, stale-while-revalidate=3600",
      },
    });
  } catch (error) {
    console.error(`[api/profile] error for ${username}:`, error);
    return NextResponse.json(
      { error: "Failed to fetch profile data" },
      { status: 500 }
    );
  }
}
