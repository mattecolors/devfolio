/** Safe JSON fetch for admin panel — surfaces real errors instead of parse failures. */
export async function adminFetch<T = unknown>(
  url: string,
  init?: RequestInit
): Promise<T> {
  const res = await fetch(url, init);
  const text = await res.text();

  if (!res.ok) {
    let message = text || `HTTP ${res.status}`;
    try {
      const parsed = JSON.parse(text) as { error?: string; detail?: string };
      message = parsed.detail
        ? `${parsed.error ?? "Request failed"}: ${parsed.detail}`
        : (parsed.error ?? message);
    } catch {
      // use raw text
    }
    throw new Error(`Request failed (${res.status}): ${message}`);
  }

  if (!text.trim()) {
    throw new Error(`Empty response from ${url}`);
  }

  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error(
      `Invalid JSON from ${url}: ${text.slice(0, 120)}`
    );
  }
}
