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
  const refresh = new URL(request.url).searchParams.get("refresh") === "true";

  if (!username || !/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
    return NextResponse.json(
      { error: "Invalid username format" },
      { status: 400 }
    );
  }

  try {
    if (refresh) {
      const user = await getUserByUsername(username);
      if (user) {
        await invalidateUserGameCache(user.id, username);
      }
    }

    const profile = await buildPortfolioProfile(username, undefined, {
      skipCache: refresh,
    });

    if (!profile) {
      console.error(`[api/profile] user not found: ${username}`);
      return NextResponse.json(
        { error: "Roblox user not found" },
        { status: 404 }
      );
    }

    console.log(
      `[api/profile] ${username}: ${profile.games.length} games, cached=${profile.cached}`
    );

    return NextResponse.json(profile, {
      headers: {
        "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=3600",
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
