import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { auth } from "@/auth";
import { isAdminRole } from "@/lib/admin-auth";

const PROTECTED_PREFIXES = ["/dashboard", "/onboard"];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  try {
    if (pathname.startsWith("/admin")) {
      const session = await auth();
      if (!session?.user?.id) {
        console.warn("[middleware] /admin denied: no session", { pathname });
        return NextResponse.redirect(new URL("/", request.url));
      }
      if (!isAdminRole(session.user.role)) {
        console.warn("[middleware] /admin denied: role", {
          pathname,
          role: session.user.role ?? "(missing)",
          userId: session.user.id,
        });
        return NextResponse.redirect(new URL("/", request.url));
      }
      return NextResponse.next();
    }

    if (PROTECTED_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
      const session = await auth();
      if (!session?.user) {
        console.warn("[middleware] auth required: no session", { pathname });
        const loginUrl = new URL("/login", request.url);
        loginUrl.searchParams.set("callbackUrl", pathname);
        return NextResponse.redirect(loginUrl);
      }
      return NextResponse.next();
    }

    return NextResponse.next();
  } catch (err) {
    console.error("[middleware] unhandled error", { pathname, err });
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
