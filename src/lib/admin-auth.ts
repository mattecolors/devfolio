import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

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

export async function loadSessionUser() {
  const session = await auth();
  if (!session?.user?.id) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      role: true,
      robloxUsername: true,
      displayName: true,
      avatarUrl: true,
      slug: true,
      bannedUntil: true,
      banPermanent: true,
      banReason: true,
      isPublic: true,
      socialLinks: true,
    },
  });

  if (!user) return null;
  return { session, user };
}

export async function getAdminSession() {
  const session = await auth();
  if (!session?.user?.id) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, role: true, robloxUsername: true },
  });

  if (!user || !isAdminRole(user.role)) return null;
  return { session, user };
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
