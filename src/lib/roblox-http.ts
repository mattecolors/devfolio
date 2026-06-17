const ROBLOX_HEADERS = { Accept: "application/json" };

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function fetchWithRetry(
  url: string,
  init?: RequestInit,
  maxRetries = 3
): Promise<Response> {
  let lastRes: Response | undefined;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    const res = await fetch(url, {
      ...init,
      headers: { ...ROBLOX_HEADERS, ...init?.headers },
      cache: "no-store",
    });

    if (res.status === 429) {
      lastRes = res;
      const backoffMs = Math.pow(2, attempt) * 500;
      console.warn(
        `[roblox-http] 429 on ${url} — retry ${attempt + 1}/${maxRetries} after ${backoffMs}ms`
      );
      await sleep(backoffMs);
      continue;
    }

    return res;
  }

  if (lastRes) return lastRes;
  throw new Error(`Failed after ${maxRetries} retries: ${url}`);
}

export async function fetchJsonWithRetry<T>(
  url: string,
  init?: RequestInit,
  maxRetries = 3
): Promise<{ res: Response; data: T }> {
  const res = await fetchWithRetry(url, init, maxRetries);
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Roblox API error: ${res.status} ${url} — ${body.slice(0, 200)}`);
  }
  const data = (await res.json()) as T;
  return { res, data };
}

export async function runThrottledBatches<T, R>(
  items: T[],
  batchSize: number,
  delayMs: number,
  fn: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = [];

  for (let i = 0; i < items.length; i += batchSize) {
    const batch = items.slice(i, i + batchSize);
    const batchResults = await Promise.all(batch.map(fn));
    results.push(...batchResults);

    if (i + batchSize < items.length) {
      await sleep(delayMs);
    }
  }

  return results;
}

/** Default throttling for Roblox group games endpoints. */
export const GROUP_BATCH_SIZE = 3;
export const GROUP_BATCH_DELAY_MS = 600;

/** Batching for universeId-list endpoints (stats, thumbnails, votes). */
export const UNIVERSE_ID_CHUNK_SIZE = 50;
export const UNIVERSE_ID_CHUNK_DELAY_MS = 600;
