import { NextResponse } from "next/server";
import { buildPortfolioProfile } from "@/lib/roblox";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ username: string }> }
) {
  const { username } = await params;

  if (!username || !/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
    return NextResponse.json(
      { error: "Invalid username format" },
      { status: 400 }
    );
  }

  try {
    const profile = await buildPortfolioProfile(username);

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
