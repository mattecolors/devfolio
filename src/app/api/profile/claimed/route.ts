import { NextResponse } from "next/server";
import { findRegisteredUser } from "@/lib/profile-db";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const username = searchParams.get("username")?.trim();

  if (!username) {
    return NextResponse.json({ error: "Missing username" }, { status: 400 });
  }

  const user = await findRegisteredUser(username);

  return NextResponse.json({
    claimed: !!user,
    username,
    slug: user?.slug ?? null,
  });
}
