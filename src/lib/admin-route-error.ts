import { NextResponse } from "next/server";

export function adminRouteError(route: string, err: unknown) {
  const message = err instanceof Error ? err.message : String(err);
  const stack = err instanceof Error ? err.stack : undefined;
  console.error(`[admin/${route}] unhandled error:`, message, stack ?? "");
  return NextResponse.json(
    { error: "Internal server error", detail: message },
    { status: 500 }
  );
}
