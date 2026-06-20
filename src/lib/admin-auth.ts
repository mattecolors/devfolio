import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import { loadSessionUser } from "@/lib/session-user";
export type UserRole = "user" | "moderator" | "owner";

export function isAdminRole(role: string | undefined | null): boolean {
  return role === "moderator" || role === "owner";
}

export function isOwnerRole(role: string | undefined | null): boolean {
  return role === "owner";
}

export function isUserBanned(user: {
  bannedUntil: Date | null;
  banPermanent: boolean;
  banReason: string | null;
}): boolean {
  if (!user.banReason && !user.banPermanent && !user.bannedUntil) {
    return false;
  }
  if (user.banPermanent) return true;
  if (user.bannedUntil && user.bannedUntil > new Date()) return true;
  return false;
}

export function ownerUsername(): string {
  return "zump4";
}

export function isOwnerAccount(robloxUsername: string): boolean {
  return robloxUsername.toLowerCase() === ownerUsername();
}

export function resolveUserRole(robloxUsername: string, existingRole?: string): UserRole {
  if (robloxUsername.toLowerCase() === ownerUsername()) {
    return "owner";
  }
  if (existingRole === "owner" || existingRole === "moderator") {
    return existingRole as UserRole;
  }
  return "user";
}

export async function getAdminSession() {
  const result = await loadSessionUser();
  if (!result.ok) return null;
  if (!isAdminRole(result.user.role)) return null;
  return { session: result.session, user: result.user };
}

export async function requireAdmin(minRole: "moderator" | "owner" = "moderator") {
  const admin = await getAdminSession();
  if (!admin) return null;
  if (minRole === "owner" && !isOwnerRole(admin.user.role)) return null;
  return admin;
}

export function canModeratorActOnTarget(
  actorRole: string,
  targetRole: string
): boolean {
  if (actorRole === "owner") {
    return targetRole !== "owner";
  }
  if (actorRole === "moderator") {
    return targetRole === "user";
  }
  return false;
}

export async function logAdminAction(input: {
  action: string;
  adminId: string;
  targetUserId?: string;
  details?: Record<string, unknown>;
}) {
  await prisma.adminActionLog.create({
    data: {
      action: input.action,
      adminId: input.adminId,
      targetUserId: input.targetUserId,
      details: (input.details ?? undefined) as Prisma.InputJsonValue | undefined,
    },
  });
}
