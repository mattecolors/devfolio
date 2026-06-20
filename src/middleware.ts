import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { edgeAuth } from "@/auth.config";

const PROTECTED_PREFIXES = ["/admin", "/dashboard", "/onboard"];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (!PROTECTED_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return NextResponse.next();
  }

  try {
    const session = await edgeAuth();
    if (!session?.user) {
      console.warn("[middleware] no session cookie", { pathname });
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  } catch (err) {
    console.error("[middleware] session read failed", { pathname, err });
    return NextResponse.next();
  }
}

export const config = {
  matcher: [
    "/admin",
    "/admin/:path*",
    "/dashboard",
    "/dashboard/:path*",
    "/onboard",
    "/onboard/:path*",
  ],
};
