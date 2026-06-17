import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { auth } from "@/auth";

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
  "claim",
  "privacy",
  "terms",
  "users",
]);

const PROTECTED_PREFIXES = ["/dashboard", "/onboard"];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const segment = pathname.split("/")[1]?.toLowerCase();

  if (segment && RESERVED.has(segment)) {
    if (PROTECTED_PREFIXES.some((p) => pathname.startsWith(p))) {
      const session = await auth();
      if (!session?.user) {
        const loginUrl = new URL("/login", request.url);
        loginUrl.searchParams.set("callbackUrl", pathname);
        return NextResponse.redirect(loginUrl);
      }
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|manifest.json|icon-.*).*)"],
};
