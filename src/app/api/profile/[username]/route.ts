import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { syncGamesFromRoblox } from "@/lib/game-sync";
import { buildProfileFromDb } from "@/lib/profile-db";
import {
  buildPortfolioProfile,
  invalidateUserGameCache,
  lookupRobloxUsername,
  lookupErrorMessage,
} from "@/lib/roblox";

export const maxDuration = 120;

export async function GET(
  request: Request,
  { params }: { params: Promise<{ username: string }> }
) {
  const { username } = await params;
  const url = new URL(request.url);
  const refresh = url.searchParams.get("refresh") === "true";
  const quick = url.searchParams.get("quick") === "true";
  const groupChunkParam = url.searchParams.get("groupChunk");
  const groupChunkIndex =
    groupChunkParam !== null && groupChunkParam !== ""
      ? parseInt(groupChunkParam, 10)
      : undefined;
  const nocache =
    refresh ||
    url.searchParams.get("nocache") === "true" ||
    url.searchParams.has("_t") ||
    groupChunkIndex !== undefined;

  if (!username || !/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
    return NextResponse.json(
      { error: "Invalid username format", code: "INVALID_USERNAME" },
      { status: 400 }
    );
  }

  try {
    const lookup = await lookupRobloxUsername(username);

    if (lookup.status === "not_found") {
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
      return NextResponse.json(
        {
          error: lookupErrorMessage(lookup.code),
          code: lookup.code,
          retryable: lookup.retryable,
        },
        { status: httpStatus }
      );
    }

    if (nocache && groupChunkIndex === 0) {
      await invalidateUserGameCache(lookup.user.id, username);
    } else if (nocache && !quick && groupChunkIndex === undefined) {
      await invalidateUserGameCache(lookup.user.id, username);
    }

    if (refresh && groupChunkIndex === undefined && !quick) {
      const claimed = await prisma.user.findFirst({
        where: {
          robloxUsername: { equals: username, mode: "insensitive" },
        },
        select: { id: true, robloxId: true, robloxUsername: true },
      });

      if (claimed) {
        try {
          await syncGamesFromRoblox(
            claimed.id,
            claimed.robloxId,
            claimed.robloxUsername,
            { force: true }
          );
        } catch (syncErr) {
          console.error(
            `[api/profile] claimed sync on refresh failed for ${username}:`,
            syncErr
          );
        }

        const dbProfile = await buildProfileFromDb(username);
        if (dbProfile) {
          console.log(
            `[api/profile] ${username}: refreshed claimed profile, ` +
              `${dbProfile.games.length} games (persisted)`
          );
          return NextResponse.json(dbProfile, {
            headers: {
              "Cache-Control": "no-store, no-cache, must-revalidate",
            },
          });
        }
      }
    }

    const profile = await buildPortfolioProfile(username, undefined, {
      skipCache: nocache && !quick,
      quick,
      groupChunkIndex:
        groupChunkIndex !== undefined && !Number.isNaN(groupChunkIndex)
          ? groupChunkIndex
          : undefined,
    });

    if (!profile) {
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
      `[api/profile] ${username}: ${profile.games.length} games, ` +
        `cached=${profile.cached}, quick=${quick}, ` +
        `chunk=${groupChunkIndex ?? "none"}, groupSync=${profile.groupSyncStatus}`
    );

    return NextResponse.json(profile, {
      headers: {
        "Cache-Control":
          nocache || quick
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
