export const APP_DOMAIN = "devfolio.lol";

export function getAppUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? `https://${APP_DOMAIN}`;
}
