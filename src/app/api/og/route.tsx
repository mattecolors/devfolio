import { NextRequest, NextResponse } from "next/server";
import { getAppUrl } from "@/lib/app-url";

export const runtime = "edge";

export async function GET(request: NextRequest) {
  const username = request.nextUrl.searchParams.get("username");

  if (!username) {
    return new Response("Missing username", { status: 400 });
  }

  const appUrl = getAppUrl();
  return NextResponse.redirect(
    new URL(`/api/og/${encodeURIComponent(username)}`, appUrl),
    307
  );
}
