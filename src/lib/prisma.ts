import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

/** Supabase session pooler allows ~15 clients — cap each Prisma instance at 1. */
function resolveDatabaseUrl(): string | undefined {
  const raw = process.env.DATABASE_URL?.trim();
  if (!raw) return undefined;

  // Prisma Accelerate / Data Proxy URLs must not be modified.
  if (raw.startsWith("prisma+") || raw.startsWith("prisma://")) {
    return raw;
  }

  let url = raw;

  // Supabase's session pooler (port 5432) caps total clients at the pool size (15), so a
  // burst of serverless instances exhausts it and sign-ins fail. The transaction pooler
  // (6543) on the same host multiplexes connections; Prisma needs pgbouncer=true there.
  if (/pooler\.supabase\.com:5432\b/.test(url)) {
    url = url.replace(/(pooler\.supabase\.com):5432\b/, "$1:6543");
  }

  if (!url.includes("connection_limit=")) {
    url += `${url.includes("?") ? "&" : "?"}connection_limit=1`;
  }
  if (url.includes(":6543") && !url.includes("pgbouncer=")) {
    url += "&pgbouncer=true";
  }
  return url;
}

const resolvedDatabaseUrl = resolveDatabaseUrl();

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
    ...(resolvedDatabaseUrl
      ? { datasources: { db: { url: resolvedDatabaseUrl } } }
      : {}),
  });

globalForPrisma.prisma = prisma;

export function isPoolExhaustedError(err: unknown): boolean {
  const message = err instanceof Error ? err.message : String(err);
  return (
    message.includes("EMAXCONNSESSION") ||
    message.includes("max clients reached")
  );
}

export async function withDbRetry<T>(
  fn: () => Promise<T>,
  retries = 5
): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (!isPoolExhaustedError(err) || attempt === retries) throw err;
      await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
    }
  }
  throw lastErr;
}
