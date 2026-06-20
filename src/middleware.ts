import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { isAdminRole } from "@/lib/admin-auth";

function clientIp(request: NextRequest): string | null {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() ?? null;
  return request.headers.get("x-real-ip");
}

async function isIpBanned(ip: string | null): Promise<boolean> {
  if (!ip) return false;
  const ban = await prisma.ipBan.findUnique({ where: { ip } });
  if (!ban) return false;
  return (
    ban.banPermanent ||
    (ban.bannedUntil !== null && ban.bannedUntil > new Date())
  );
}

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

  if (pathname.startsWith("/admin")) {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.redirect(new URL("/", request.url));
    }
    const ip = clientIp(request);
    if (await isIpBanned(ip)) {
      return NextResponse.redirect(new URL("/login?error=AccountSuspended", request.url));
    }
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true },
    });
    if (!user || !isAdminRole(user.role)) {
      return NextResponse.redirect(new URL("/", request.url));
    }
    if (ip) {
      void prisma.user.update({
        where: { id: session.user.id },
        data: { lastKnownIp: ip },
      });
    }
    return NextResponse.next();
  }

  if (segment && RESERVED.has(segment)) {
    if (PROTECTED_PREFIXES.some((p) => pathname.startsWith(p))) {
      const session = await auth();
      if (!session?.user) {
        const loginUrl = new URL("/login", request.url);
        loginUrl.searchParams.set("callbackUrl", pathname);
        return NextResponse.redirect(loginUrl);
      }
      const ip = clientIp(request);
      if (await isIpBanned(ip)) {
        return NextResponse.redirect(new URL("/login?error=AccountSuspended", request.url));
      }
      if (ip) {
        void prisma.user.update({
          where: { id: session.user.id },
          data: { lastKnownIp: ip },
        });
      }
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|manifest.json|icon-.*).*)"],
};
