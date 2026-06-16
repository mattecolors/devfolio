const GENRE_MAP: Record<number, string> = {
  2: "Building",
  3: "Horror",
  4: "Town and City",
  5: "Military",
  6: "Comedy",
  7: "Biography",
  8: "RPG",
  9: "Sci-Fi",
  10: "Fantasy",
  11: "Fighting",
  12: "Western",
  13: "Skate",
  14: "Sports",
  15: "Naval",
};

const HIDDEN_GENRES = new Set(["all", ""]);

export function mapGenre(genre: string | number | undefined): string | null {
  if (genre === undefined || genre === null) return null;

  if (typeof genre === "number") {
    if (genre === 1) return null;
    return GENRE_MAP[genre] ?? null;
  }

  const normalized = genre.trim();
  if (HIDDEN_GENRES.has(normalized.toLowerCase())) return null;

  const asNum = parseInt(normalized, 10);
  if (!isNaN(asNum)) {
    if (asNum === 1) return null;
    return GENRE_MAP[asNum] ?? null;
  }

  return normalized;
}
