export const ROLE_VERIFICATION_ENABLED = true;

/** Role-name terms that disqualify rank >= 200 from group game inclusion. */
export const NON_DEV_ROLE_TERMS = [
  "member",
  "guest",
  "visitor",
  "fan",
  "follower",
  "vip",
  "subscriber",
];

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
  if (!ROLE_VERIFICATION_ENABLED) return false;
  return rank <= 5 && matchesOwnerFounderKeyword(roleName);
}

/**
 * Whether a group's games should be included in the user's portfolio.
 *
 * INCLUDE if:
 *  - userId matches group owner.id, OR
 *  - role rank >= 200 AND role name lacks non-dev terms (member, fan, etc.)
 *
 * EXCLUDE if:
 *  - role rank <= 5 (joke-renamed default rank), OR
 *  - does not meet inclusion criteria above
 */
export function shouldIncludeGroupGames(input: {
  userId: number;
  groupOwnerId: number;
  roleName: string;
  roleRank: number;
}): boolean {
  if (!ROLE_VERIFICATION_ENABLED) return true;

  const { userId, groupOwnerId, roleName, roleRank } = input;

  if (roleRank <= 5) return false;

  if (groupOwnerId > 0 && userId === groupOwnerId) return true;

  if (roleRank >= 200) {
    const lower = roleName.toLowerCase().trim();
    return !NON_DEV_ROLE_TERMS.some((term) => lower.includes(term));
  }

  return false;
}

/** Whether we need a groups/{id} owner lookup for this membership. */
export function needsOwnerLookup(roleName: string, roleRank: number): boolean {
  if (!ROLE_VERIFICATION_ENABLED) return false;
  if (roleRank <= 5) return false;
  if (roleRank >= 200) {
    const lower = roleName.toLowerCase().trim();
    return NON_DEV_ROLE_TERMS.some((term) => lower.includes(term));
  }
  // Rank 6–199 can only qualify via ownership
  return true;
}

export function assessGroupRoleTrust(input: {
  roleName: string;
  roleRank: number;
  userId: number;
  groupOwnerId: number;
}): RoleTrustAssessment {
  const { roleName, roleRank, userId, groupOwnerId } = input;

  if (!ROLE_VERIFICATION_ENABLED) {
    return {
      trustLevel: "trusted_role",
      includeInVerification: true,
    };
  }

  if (groupOwnerId > 0 && userId === groupOwnerId) {
    return {
      trustLevel: "verified_owner",
      includeInVerification: true,
    };
  }

  if (isSuspiciousRenamedRank(roleName, roleRank)) {
    return {
      trustLevel: "suspicious_rank",
      includeInVerification: false,
      displayNote: "Unverified (role mismatch)",
    };
  }

  if (
    matchesOwnerFounderKeyword(roleName) &&
    groupOwnerId > 0 &&
    userId !== groupOwnerId
  ) {
    return {
      trustLevel: "role_name_mismatch",
      includeInVerification: false,
      displayNote: "Unverified (role mismatch)",
    };
  }

  if (
    shouldIncludeGroupGames({ userId, groupOwnerId, roleName, roleRank })
  ) {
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

/** @deprecated prefer shouldIncludeGroupGames when group owner id is known */
export function isDeveloperRole(roleName: string, rank: number): boolean {
  if (!ROLE_VERIFICATION_ENABLED) return true;
  if (rank <= 5) return false;
  if (rank >= 200) {
    const lower = roleName.toLowerCase().trim();
    return !NON_DEV_ROLE_TERMS.some((term) => lower.includes(term));
  }
  return false;
}
