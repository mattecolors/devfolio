/** TEMP DISABLED — re-enable after basic totals are confirmed correct */
export const ROLE_VERIFICATION_ENABLED = false;

const OWNER_FOUNDER_KEYWORDS = [
  "owner",
  "co-owner",
  "coowner",
  "co owner",
  "founder",
  "co-founder",
  "cofounder",
  "president",
  "ceo",
];

const DEV_KEYWORDS = [
  "owner",
  "co-owner",
  "coowner",
  "co owner",
  "founder",
  "co-founder",
  "cofounder",
  "creator",
  "director",
  "executive",
  "president",
  "ceo",
  "lead",
  "developer",
  "dev",
  "game developer",
  "game dev",
  "head developer",
  "head dev",
  "lead developer",
  "lead dev",
  "senior developer",
  "senior dev",
  "administrator",
  "admin",
  "head admin",
  "senior admin",
  "manager",
  "head manager",
  "supervisor",
  "producer",
  "studio head",
  "jr developer",
  "jr dev",
  "junior developer",
  "junior dev",
  "principal developer",
  "software developer",
  "software engineer",
  "engineer",
  "programmer",
  "scripter",
  "head scripter",
  "lead scripter",
  "senior scripter",
  "builder",
  "head builder",
  "lead builder",
  "senior builder",
  "animator",
  "head animator",
  "lead animator",
  "rigger",
  "3d artist",
  "2d artist",
  "ui designer",
  "ux designer",
  "ui/ux",
  "artist",
  "graphic designer",
  "vfx artist",
  "sfx artist",
  "operations manager",
  "project manager",
  "community manager",
  "content manager",
  "asset manager",
  "staff",
  "head staff",
  "senior staff",
  "team member",
  "contributor",
  "content creator",
  "content dev",
  "content developer",
  "tester",
  "qa tester",
  "quality assurance",
  "beta tester",
  "intern",
  "trial developer",
  "trial dev",
  "trial member",
  "assistant developer",
  "assistant dev",
  "assistant",
  "associate developer",
  "associate",
];

const EXCLUDED_RANK_NAMES = [
  "member",
  "player",
  "visitor",
  "guest",
  "fan",
  "follower",
  "vip",
];

export type RoleTrustLevel =
  | "verified_owner"
  | "trusted_role"
  | "suspicious_rank"
  | "role_name_mismatch"
  | "low_rank";

export interface RoleTrustAssessment {
  trustLevel: RoleTrustLevel;
  includeInVerification: boolean;
  displayNote?: string;
}

export function matchesOwnerFounderKeyword(roleName: string): boolean {
  const lower = roleName.toLowerCase().trim();
  return OWNER_FOUNDER_KEYWORDS.some((keyword) => lower.includes(keyword));
}

/** @deprecated use matchesOwnerFounderKeyword for owner checks */
export function matchesPrivilegedKeyword(roleName: string): boolean {
  return matchesOwnerFounderKeyword(roleName);
}

/** Rank 0–5 with a privileged-sounding name = joke-rename pattern. */
export function isSuspiciousRenamedRank(
  roleName: string,
  rank: number
): boolean {
  // TEMP DISABLED — re-enable after basic totals are confirmed correct
  if (!ROLE_VERIFICATION_ENABLED) return false;
  return rank <= 5 && matchesOwnerFounderKeyword(roleName);
}

export function assessGroupRoleTrust(input: {
  roleName: string;
  roleRank: number;
  userId: number;
  groupOwnerId: number;
}): RoleTrustAssessment {
  const { roleName, roleRank, userId, groupOwnerId } = input;

  // TEMP DISABLED — re-enable after basic totals are confirmed correct
  if (!ROLE_VERIFICATION_ENABLED) {
    return {
      trustLevel: "trusted_role",
      includeInVerification: true,
    };
  }

  if (userId === groupOwnerId) {
    return {
      trustLevel: "verified_owner",
      includeInVerification: true,
    };
  }

  if (matchesOwnerFounderKeyword(roleName) && userId !== groupOwnerId) {
    return {
      trustLevel: "role_name_mismatch",
      includeInVerification: false,
      displayNote: "Unverified (role mismatch)",
    };
  }

  if (isSuspiciousRenamedRank(roleName, roleRank)) {
    return {
      trustLevel: "suspicious_rank",
      includeInVerification: false,
      displayNote: "Unverified (role mismatch)",
    };
  }

  if (isDeveloperRole(roleName, roleRank)) {
    return {
      trustLevel: "trusted_role",
      includeInVerification: true,
    };
  }

  return {
    trustLevel: "low_rank",
    includeInVerification: false,
  };
}

export function isDeveloperRole(roleName: string, rank: number): boolean {
  // TEMP DISABLED — re-enable after basic totals are confirmed correct
  if (!ROLE_VERIFICATION_ENABLED) return true;

  const lower = roleName.toLowerCase().trim();

  if (isSuspiciousRenamedRank(roleName, rank)) {
    return false;
  }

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
