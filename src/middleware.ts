import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const RESERVED = new Set([
  "preview",
  "explore",
  "dashboard",
  "onboard",
  "api",
  "admin",
  "settings",
  "login",
  "auth",
]);

export function middleware(request: NextRequest) {
  const segment = request.nextUrl.pathname.split("/")[1]?.toLowerCase();

  if (segment && RESERVED.has(segment)) {
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|manifest.json|icon-.*).*)"],
};
