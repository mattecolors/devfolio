/** Established devs used as landing/explore examples — never show claim banner. */
export const FEATURED_EXAMPLE_USERNAMES = [
  "defaultio",
  "asimo3089",
  "stickmasterluke",
] as const;

export function isFeaturedExample(username: string): boolean {
  return (FEATURED_EXAMPLE_USERNAMES as readonly string[]).includes(
    username.toLowerCase()
  );
}
