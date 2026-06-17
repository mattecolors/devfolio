const DEBUG_USERS = new Set(
  (process.env.DEBUG_USER ?? "zump4")
    .split(",")
    .map((u) => u.trim().toLowerCase())
    .filter(Boolean)
);

export function isDebugUser(username?: string | null): boolean {
  if (!username) return false;
  return DEBUG_USERS.has(username.toLowerCase());
}

export function debugLog(username: string | undefined, ...args: unknown[]): void {
  if (username && isDebugUser(username)) {
    console.log(`[roblox:debug:${username}]`, ...args);
  }
}
