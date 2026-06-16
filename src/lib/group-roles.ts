const DEV_KEYWORDS = [
  "owner", "co-owner", "coowner", "co owner", "founder", "co-founder", "cofounder",
  "creator", "studio head", "director", "executive", "president", "ceo", "lead",
  "developer", "dev", "game developer", "game dev", "head developer", "head dev",
  "lead developer", "lead dev", "senior developer", "senior dev", "jr developer",
  "jr dev", "junior developer", "junior dev", "principal developer",
  "software developer", "software engineer", "engineer", "programmer",
  "scripter", "head scripter", "lead scripter", "senior scripter",
  "builder", "head builder", "lead builder", "senior builder",
  "animator", "head animator", "lead animator", "rigger",
  "3d artist", "2d artist", "ui designer", "ux designer", "ui/ux",
  "artist", "graphic designer", "vfx artist", "sfx artist",
  "manager", "head manager", "operations manager", "project manager",
  "administrator", "admin", "head admin", "senior admin",
  "supervisor", "coordinator", "producer", "product manager",
  "community manager", "content manager", "asset manager",
  "staff", "head staff", "senior staff", "team member", "contributor",
  "content creator", "content dev", "content developer",
  "tester", "qa tester", "quality assurance", "beta tester",
  "intern", "trial developer", "trial dev", "trial member",
  "assistant developer", "assistant dev", "assistant",
  "associate developer", "associate",
];

const EXCLUDED_RANK_NAMES = [
  "member", "player", "visitor", "guest", "fan", "follower", "vip",
];

export function isDeveloperRole(roleName: string, rank: number): boolean {
  const lower = roleName.toLowerCase().trim();

  if (lower === "mod" || lower === "moderator") {
    return rank >= 100;
  }

  if (rank >= 200) return true;

  if (rank >= 100) {
    const excluded = EXCLUDED_RANK_NAMES.some((term) => lower.includes(term));
    if (!excluded) return true;
  }

  return DEV_KEYWORDS.some((keyword) => lower.includes(keyword));
}
