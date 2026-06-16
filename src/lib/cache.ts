const CACHE_TTL = 30 * 60; // 30 minutes

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const memoryCache = new Map<string, CacheEntry<unknown>>();

async function getFromRedis<T>(key: string): Promise<T | null> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!url || !token) return null;

  try {
    const res = await fetch(`${url}/get/${encodeURIComponent(key)}`, {
      headers: { Authorization: `Bearer ${token}` },
      next: { revalidate: 0 },
    });

    if (!res.ok) return null;
    const json = await res.json();
    if (!json.result) return null;
    return JSON.parse(json.result) as T;
  } catch {
    return null;
  }
}

async function setInRedis<T>(key: string, data: T, ttl: number): Promise<void> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!url || !token) return;

  try {
    await fetch(`${url}/set/${encodeURIComponent(key)}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ value: JSON.stringify(data), ex: ttl }),
    });
  } catch {
    // Redis unavailable — memory cache still works
  }
}

export async function cacheGet<T>(key: string): Promise<T | null> {
  const entry = memoryCache.get(key);
  if (entry && entry.expiresAt > Date.now()) {
    return entry.data as T;
  }

  const redisData = await getFromRedis<T>(key);
  if (redisData) {
    memoryCache.set(key, {
      data: redisData,
      expiresAt: Date.now() + CACHE_TTL * 1000,
    });
    return redisData;
  }

  return null;
}

export async function cacheSet<T>(
  key: string,
  data: T,
  ttl = CACHE_TTL
): Promise<void> {
  memoryCache.set(key, {
    data,
    expiresAt: Date.now() + ttl * 1000,
  });
  await setInRedis(key, data, ttl);
}

export async function cacheDelete(key: string): Promise<void> {
  memoryCache.delete(key);

  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return;

  try {
    await fetch(`${url}/del/${encodeURIComponent(key)}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    // ignore
  }
}

export async function cacheGetOrSet<T>(
  key: string,
  fetcher: () => Promise<T>,
  ttl = CACHE_TTL
): Promise<{ data: T; cached: boolean }> {
  const cached = await cacheGet<T>(key);
  if (cached) {
    return { data: cached, cached: true };
  }

  const data = await fetcher();
  await cacheSet(key, data, ttl);
  return { data, cached: false };
}
