import type { RobloxUser } from "@/types";
import { cacheGet, cacheSet } from "./cache";

const LOOKUP_URL = "https://users.roblox.com/v1/usernames/users";
const RETRY_DELAY_MS = 600;

export type UsernameLookupErrorCode =
  | "RATE_LIMITED"
  | "NETWORK"
  | "SERVER_ERROR"
  | "PARSE_ERROR";

export type UsernameLookupResult =
  | { status: "found"; user: RobloxUser }
  | { status: "not_found" }
  | {
      status: "error";
      code: UsernameLookupErrorCode;
      message: string;
      retryable: boolean;
      httpStatus?: number;
    };

interface UsernameMatch {
  requestedUsername: string;
  id: number;
  name: string;
  displayName: string;
}

async function sleep(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchUserProfile(userId: number): Promise<RobloxUser> {
  const res = await fetch(`https://users.roblox.com/v1/users/${userId}`, {
    headers: { Accept: "application/json" },
    cache: "no-store",
  });

  const rawBody = await res.text();
  console.log(
    `[roblox] user profile lookup userId=${userId} status=${res.status} body=${rawBody.slice(0, 500)}`
  );

  if (!res.ok) {
    throw new Error(`User profile fetch failed: ${res.status}`);
  }

  return JSON.parse(rawBody) as RobloxUser;
}

async function performUsernameLookup(
  username: string,
  attempt: number
): Promise<UsernameLookupResult> {
  const body = {
    usernames: [username],
    excludeBannedUsers: true,
  };

  console.log(
    `[roblox] username lookup attempt=${attempt} request body:`,
    JSON.stringify(body)
  );

  let res: Response;
  let rawBody: string;

  try {
    res = await fetch(LOOKUP_URL, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    rawBody = await res.text();
  } catch (err) {
    console.error(`[roblox] username lookup network error for ${username}:`, err);
    return {
      status: "error",
      code: "NETWORK",
      message: "Network error reaching Roblox",
      retryable: true,
    };
  }

  console.log(
    `[roblox] username lookup attempt=${attempt} status=${res.status} raw body:`,
    rawBody
  );

  if (res.status === 429) {
    return {
      status: "error",
      code: "RATE_LIMITED",
      message: "Roblox rate limit hit",
      retryable: true,
      httpStatus: 429,
    };
  }

  if (res.status >= 500) {
    return {
      status: "error",
      code: "SERVER_ERROR",
      message: `Roblox server error (${res.status})`,
      retryable: true,
      httpStatus: res.status,
    };
  }

  if (!res.ok) {
    return {
      status: "error",
      code: "SERVER_ERROR",
      message: `Roblox lookup failed (${res.status})`,
      retryable: res.status >= 500 || res.status === 429,
      httpStatus: res.status,
    };
  }

  let json: { data?: UsernameMatch[] };
  try {
    json = JSON.parse(rawBody) as { data?: UsernameMatch[] };
  } catch (err) {
    console.error(`[roblox] username lookup parse error for ${username}:`, err);
    return {
      status: "error",
      code: "PARSE_ERROR",
      message: "Invalid response from Roblox",
      retryable: true,
      httpStatus: res.status,
    };
  }

  const match = json.data?.[0];
  if (!match) {
    console.log(
      `[roblox] username lookup confirmed not found: ${username} (empty data array, status 200)`
    );
    return { status: "not_found" };
  }

  try {
    const user = await fetchUserProfile(match.id);
    return { status: "found", user };
  } catch (err) {
    console.error(
      `[roblox] username lookup profile fetch failed for ${username} id=${match.id}:`,
      err
    );
    return {
      status: "error",
      code: "SERVER_ERROR",
      message: "Failed to load Roblox user profile",
      retryable: true,
      httpStatus: res.status,
    };
  }
}

export async function lookupRobloxUsername(
  username: string
): Promise<UsernameLookupResult> {
  const cacheKey = `user:username:v2:${username.toLowerCase()}`;
  const cached = await cacheGet<RobloxUser>(cacheKey);
  if (cached) {
    console.log(`[roblox] username lookup cache hit: ${username}`);
    return { status: "found", user: cached };
  }

  let result = await performUsernameLookup(username, 1);

  if (result.status === "error" && result.retryable) {
    console.log(
      `[roblox] username lookup retrying ${username} after ${RETRY_DELAY_MS}ms (${result.code})`
    );
    await sleep(RETRY_DELAY_MS);
    result = await performUsernameLookup(username, 2);
  }

  if (result.status === "found") {
    await cacheSet(cacheKey, result.user);
  }

  return result;
}

export function lookupErrorMessage(code: UsernameLookupErrorCode): string {
  if (code === "RATE_LIMITED") {
    return "Please try again in a moment — Roblox is rate limiting requests.";
  }
  return "Something went wrong — try again in a moment.";
}
