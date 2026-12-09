import { readFile } from "node:fs/promises";
import { join } from "node:path";

type FontWeight = 400 | 500 | 600 | 700;
export type OgFont = { name: string; data: Buffer; weight: FontWeight; style: "normal" };

let fontsPromise: Promise<OgFont[]> | null = null;

/** Geist for OG images. Falls back to the renderer's default font if the files can't be read. */
export function loadOgFonts(): Promise<OgFont[]> {
  fontsPromise ??= (async () => {
    const files: [string, FontWeight][] = [
      ["Geist-Regular.ttf", 400],
      ["Geist-Medium.ttf", 500],
      ["Geist-SemiBold.ttf", 600],
      ["Geist-Bold.ttf", 700],
    ];
    try {
      return await Promise.all(
        files.map(async ([file, weight]) => ({
          name: "Geist",
          data: await readFile(join(process.cwd(), "assets/fonts", file)),
          weight,
          style: "normal" as const,
        }))
      );
    } catch (err) {
      console.error("[og] font load failed, using default font:", err);
      fontsPromise = null;
      return [];
    }
  })();
  return fontsPromise;
}

/** Fetch a remote image as a data URI so one dead URL can't break the whole render. */
export async function toDataUri(url: string | null | undefined, timeoutMs = 2500): Promise<string | null> {
  if (!url) return null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
    if (!res.ok) return null;
    const type = res.headers.get("content-type") ?? "image/png";
    if (!/png|jpe?g/i.test(type)) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    return `data:${type.split(";")[0]};base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}

/** DevFolio mark as an inline SVG data URI. */
export const LOGO_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect x="3.6" y="3.2" width="15.5" height="21" rx="4.2" fill="#335fff" opacity=".32" transform="rotate(-16 11.35 13.7)"/><rect x="6.6" y="4.6" width="15.5" height="21" rx="4.2" fill="#335fff" opacity=".62" transform="rotate(-6 14.35 15.1)"/><g transform="rotate(5 17.6 16.8)"><rect x="9.8" y="6.3" width="15.6" height="21" rx="4.2" fill="#4268ff"/><rect x="13.3" y="17.6" width="2.3" height="5.4" rx="1.15" fill="#fff"/><rect x="16.45" y="14" width="2.3" height="9" rx="1.15" fill="#fff"/><rect x="19.6" y="10.4" width="2.3" height="12.6" rx="1.15" fill="#fff"/></g></svg>`
)}`;

/** Standard blank profile silhouette, used when a user has no headshot. */
export const BLANK_AVATAR_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 44 44"><rect width="44" height="44" fill="#c4c9d2"/><circle cx="22" cy="17" r="8" fill="#f2f4f7"/><path d="M6 44c0-9.4 7.2-15 16-15s16 5.6 16 15z" fill="#f2f4f7"/></svg>`
)}`;
