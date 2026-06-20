import NextAuth from "next-auth";
import type { NextAuthConfig } from "next-auth";
import type { OIDCConfig } from "next-auth/providers";
import Credentials from "next-auth/providers/credentials";
import { prisma } from "@/lib/prisma";
import { getUserByUsername } from "@/lib/roblox";
import { getAuthUrl, logAuthEnvStatus } from "@/lib/auth-url";
import { authConfig as edgeAuthConfig } from "@/auth.config";
import {
  isUserBanned,
  isOwnerAccount,
  type UserRole,
} from "@/lib/admin-auth";

interface RobloxProfile {
  sub: string;
  name?: string;
  nickname?: string;
  preferred_username?: string;
  picture?: string;
}

function slugFromUsername(username: string): string {
  return username.toLowerCase().replace(/[^a-z0-9_]/g, "");
}

async function ensureUniqueSlug(base: string): Promise<string> {
  let slug = base;
  let attempt = 0;
  while (await prisma.user.findUnique({ where: { slug } })) {
    attempt += 1;
    slug = `${base}-${attempt}`;
  }
  return slug;
}

export async function upsertRobloxUser(input: {
  robloxId: string;
  robloxUsername: string;
  displayName: string;
  avatarUrl: string;
  lastKnownIp?: string;
}) {
  const existing = await prisma.user.findUnique({
    where: { robloxId: input.robloxId },
  });

  const isOwner = isOwnerAccount(input.robloxUsername);

  if (existing) {
    return prisma.user.update({
      where: { id: existing.id },
      data: {
        robloxUsername: input.robloxUsername,
        displayName: input.displayName,
        avatarUrl: input.avatarUrl,
        image: input.avatarUrl,
        name: input.displayName,
        ...(isOwner ? { role: "owner" as const } : {}),
        ...(input.lastKnownIp ? { lastKnownIp: input.lastKnownIp } : {}),
      },
    });
  }

  const slug = await ensureUniqueSlug(slugFromUsername(input.robloxUsername));

  return prisma.user.create({
    data: {
      robloxId: input.robloxId,
      robloxUsername: input.robloxUsername,
      displayName: input.displayName,
      avatarUrl: input.avatarUrl,
      image: input.avatarUrl,
      name: input.displayName,
      email: `${input.robloxId}@roblox.oauth`,
      slug,
      role: isOwner ? "owner" : "user",
      theme: {},
      socialLinks: {},
      ...(input.lastKnownIp ? { lastKnownIp: input.lastKnownIp } : {}),
    },
  });
}

async function syncEffectiveUserRole(userId: string): Promise<UserRole | undefined> {
  const dbUser = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      role: true,
      robloxUsername: true,
      slug: true,
      displayName: true,
      avatarUrl: true,
    },
  });
  if (!dbUser) return undefined;

  if (!isOwnerAccount(dbUser.robloxUsername)) {
    return dbUser.role as UserRole;
  }

  if (dbUser.role !== "owner") {
    await prisma.user.update({
      where: { id: userId },
      data: { role: "owner" },
    });
    return "owner";
  }

  return "owner";
}

function applyUserToToken(
  token: Record<string, unknown>,
  dbUser: {
    id: string;
    slug: string;
    robloxUsername: string;
    displayName: string;
    avatarUrl: string;
    role: string;
  }
) {
  token.id = dbUser.id;
  token.slug = dbUser.slug;
  token.robloxUsername = dbUser.robloxUsername;
  token.displayName = dbUser.displayName;
  token.avatarUrl = dbUser.avatarUrl;
  token.role = dbUser.role;
}

async function assertUserCanSignIn(userId: string): Promise<boolean> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      bannedUntil: true,
      banPermanent: true,
      banReason: true,
      lastKnownIp: true,
    },
  });
  if (!user) return false;
  if (isUserBanned(user)) return false;

  if (user.lastKnownIp) {
    const ipBan = await prisma.ipBan.findUnique({
      where: { ip: user.lastKnownIp },
    });
    if (ipBan) {
      const active =
        ipBan.banPermanent ||
        (ipBan.bannedUntil !== null && ipBan.bannedUntil > new Date());
      if (active) return false;
    }
  }

  return true;
}

const robloxClientId = process.env.ROBLOX_CLIENT_ID;
const robloxClientSecret = process.env.ROBLOX_CLIENT_SECRET;

const robloxProvider: OIDCConfig<RobloxProfile> | null =
  robloxClientId && robloxClientSecret
    ? {
        id: "roblox",
        name: "Roblox",
        type: "oidc" as const,
        issuer: "https://apis.roblox.com/oauth/",
        clientId: robloxClientId,
        clientSecret: robloxClientSecret,
        checks: ["pkce", "state"],
        authorization: {
          params: { scope: "openid profile" },
        },
        profile(profile: RobloxProfile) {
          const username =
            profile.preferred_username ?? profile.nickname ?? profile.name ?? "user";
          return {
            id: profile.sub,
            name: profile.nickname ?? username,
            email: `${profile.sub}@roblox.oauth`,
            image: profile.picture ?? "",
          };
        },
      }
    : null;

const fullAuthConfig: NextAuthConfig = {
  ...edgeAuthConfig,
  providers: [
    ...(robloxProvider ? [robloxProvider] : []),
    Credentials({
      id: "bio-verify",
      name: "Bio Verification",
      credentials: {
        username: { label: "Username", type: "text" },
        code: { label: "Code", type: "text" },
      },
      async authorize(credentials) {
        const username = credentials?.username?.toString().trim();
        const code = credentials?.code?.toString().trim();
        if (!username || !code) return null;

        const pending = await prisma.bioVerification.findFirst({
          where: {
            username: { equals: username, mode: "insensitive" },
            code,
            expiresAt: { gt: new Date() },
          },
        });
        if (!pending) return null;

        const robloxUser = await getUserByUsername(username);
        if (!robloxUser) return null;
        if (robloxUser.id.toString() !== pending.robloxId) return null;
        if (!robloxUser.description?.includes(code)) return null;

        const avatarRes = await fetch(
          `https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${robloxUser.id}&size=150x150&format=Png&isCircular=true`
        );
        let avatarUrl = "";
        if (avatarRes.ok) {
          const json = (await avatarRes.json()) as {
            data?: { imageUrl?: string }[];
          };
          avatarUrl = json.data?.[0]?.imageUrl ?? "";
        }

        const user = await upsertRobloxUser({
          robloxId: robloxUser.id.toString(),
          robloxUsername: robloxUser.name,
          displayName: robloxUser.displayName,
          avatarUrl,
        });

        if (!(await assertUserCanSignIn(user.id))) {
          return null;
        }

        await prisma.bioVerification.delete({ where: { id: pending.id } });

        return {
          id: user.id,
          name: user.displayName,
          email: user.email,
          image: user.avatarUrl,
        };
      },
    }),
  ],
  callbacks: {
    async signIn({ account, profile, user }) {
      if (account?.provider === "roblox" && profile) {
        const p = profile as RobloxProfile;
        const username =
          p.preferred_username ?? p.nickname ?? p.name ?? "user";
        try {
          const dbUser = await upsertRobloxUser({
            robloxId: p.sub,
            robloxUsername: username,
            displayName: p.nickname ?? username,
            avatarUrl: p.picture ?? "",
          });
          if (!(await assertUserCanSignIn(dbUser.id))) {
            return "/login?error=AccountSuspended";
          }
        } catch (err) {
          console.error("[auth/signIn] roblox upsertRobloxUser failed:", err);
          return false;
        }
      } else if (user?.id) {
        if (!(await assertUserCanSignIn(user.id))) {
          return "/login?error=AccountSuspended";
        }
      }
      return true;
    },
    async jwt({ token, user, account, profile }) {
      try {
        if (account?.provider === "roblox" && profile) {
          const p = profile as RobloxProfile;
          const dbUser = await prisma.user.findUnique({
            where: { robloxId: p.sub },
          });
          if (dbUser) {
            const role = await syncEffectiveUserRole(dbUser.id);
            applyUserToToken(token, { ...dbUser, role: role ?? dbUser.role });
          }
        } else if (user?.id) {
          const role = await syncEffectiveUserRole(user.id);
          const dbUser = await prisma.user.findUnique({
            where: { id: user.id },
          });
          if (dbUser) {
            applyUserToToken(token, { ...dbUser, role: role ?? dbUser.role });
          }
        } else if (token.id) {
          const role = await syncEffectiveUserRole(token.id as string);
          const dbUser = await prisma.user.findUnique({
            where: { id: token.id as string },
            select: {
              id: true,
              role: true,
              slug: true,
              robloxUsername: true,
              displayName: true,
              avatarUrl: true,
            },
          });
          if (dbUser) {
            applyUserToToken(token, { ...dbUser, role: role ?? dbUser.role });
          }
        }
      } catch (err) {
        console.error("[auth/jwt] callback failed", {
          tokenId: token.id,
          err,
        });
      }
      return token;
    },
    session: edgeAuthConfig.callbacks!.session!,
  },
  debug: process.env.NODE_ENV === "development",
};

logAuthEnvStatus();

if (!robloxProvider) {
  console.error(
    "[auth] Roblox OAuth provider disabled — set ROBLOX_CLIENT_ID and ROBLOX_CLIENT_SECRET"
  );
}

// Pin AUTH_URL when not explicitly set so OAuth state/callbacks match the deployment origin.
if (!process.env.AUTH_URL && !process.env.NEXTAUTH_URL) {
  const resolved = getAuthUrl();
  if (resolved) {
    process.env.AUTH_URL = resolved;
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth(fullAuthConfig);
