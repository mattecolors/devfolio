import { NextResponse } from "next/server";
import {
  buildPortfolioProfile,
  invalidateUserGameCache,
  lookupRobloxUsername,
  lookupErrorMessage,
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
      { error: "Invalid username format", code: "INVALID_USERNAME" },
      { status: 400 }
    );
  }

  try {
    const lookup = await lookupRobloxUsername(username);

    if (lookup.status === "not_found") {
      console.error(
        `[api/profile] username confirmed not found by Roblox: ${username}`
      );
      return NextResponse.json(
        {
          error: "Roblox user not found",
          code: "USER_NOT_FOUND",
          retryable: false,
        },
        { status: 404 }
      );
    }

    if (lookup.status === "error") {
      const httpStatus = lookup.httpStatus === 429 ? 429 : 503;
      console.error(
        `[api/profile] username lookup failed for ${username}: ${lookup.code} (${lookup.message})`
      );
      return NextResponse.json(
        {
          error: lookupErrorMessage(lookup.code),
          code: lookup.code,
          retryable: lookup.retryable,
        },
        { status: httpStatus }
      );
    }

    if (nocache) {
      await invalidateUserGameCache(lookup.user.id, username);
    }

    const profile = await buildPortfolioProfile(username, undefined, {
      skipCache: nocache,
    });

    if (!profile) {
      console.error(
        `[api/profile] profile build returned null for ${username} (user exists — likely timeout or fetch error)`
      );
      return NextResponse.json(
        {
          error: "Something went wrong — try again in a moment.",
          code: "PROFILE_BUILD_FAILED",
          retryable: true,
        },
        { status: 503 }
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
      {
        error: "Something went wrong — try again in a moment.",
        code: "INTERNAL_ERROR",
        retryable: true,
      },
      { status: 503 }
    );
  }
}
