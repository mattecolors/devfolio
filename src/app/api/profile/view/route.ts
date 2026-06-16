import { NextResponse } from "next/server";
import { recordProfileView } from "@/lib/profile-db";
import { auth } from "@/auth";

export async function POST(request: Request) {
  const { slug } = (await request.json()) as { slug?: string };
  if (!slug) {
    return NextResponse.json({ error: "Missing slug" }, { status: 400 });
  }

  const session = await auth();
  await recordProfileView(slug, session?.user?.id);

  return NextResponse.json({ success: true });
}
