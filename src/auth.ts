import NextAuth from "next-auth";
import type { NextAuthConfig } from "next-auth";
import type { OIDCConfig } from "next-auth/providers";
import Credentials from "next-auth/providers/credentials";
import { prisma } from "@/lib/prisma";
import { getUserByUsername } from "@/lib/roblox";
import { getAppUrl } from "@/lib/app-url";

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
}) {
  const existing = await prisma.user.findUnique({
    where: { robloxId: input.robloxId },
  });

  if (existing) {
    return prisma.user.update({
      where: { id: existing.id },
      data: {
        robloxUsername: input.robloxUsername,
        displayName: input.displayName,
        avatarUrl: input.avatarUrl,
        image: input.avatarUrl,
        name: input.displayName,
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
      theme: {},
      socialLinks: {},
    },
  });
}

const robloxProvider: OIDCConfig<RobloxProfile> = {
  id: "roblox",
  name: "Roblox",
  type: "oidc" as const,
  issuer: "https://apis.roblox.com/oauth/",
  clientId: process.env.ROBLOX_CLIENT_ID,
  clientSecret: process.env.ROBLOX_CLIENT_SECRET,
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
};

export const authConfig: NextAuthConfig = {
  secret: process.env.AUTH_SECRET,
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60,
    updateAge: 24 * 60 * 60,
  },
  providers: [
    robloxProvider,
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
  pages: {
    signIn: "/login",
  },
  callbacks: {
    async signIn({ account, profile }) {
      if (account?.provider === "roblox" && profile) {
        const p = profile as RobloxProfile;
        const username =
          p.preferred_username ?? p.nickname ?? p.name ?? "user";
        try {
          await upsertRobloxUser({
            robloxId: p.sub,
            robloxUsername: username,
            displayName: p.nickname ?? username,
            avatarUrl: p.picture ?? "",
          });
        } catch (err) {
          console.error("[auth] signIn roblox upsertRobloxUser failed:", err);
          return false;
        }
      }
      return true;
    },
    async jwt({ token, user, account, profile }) {
      if (account?.provider === "roblox" && profile) {
        const p = profile as RobloxProfile;
        const dbUser = await prisma.user.findUnique({
          where: { robloxId: p.sub },
        });
        if (dbUser) {
          token.id = dbUser.id;
          token.slug = dbUser.slug;
          token.robloxUsername = dbUser.robloxUsername;
          token.displayName = dbUser.displayName;
          token.avatarUrl = dbUser.avatarUrl;
        }
      } else if (user?.id) {
        const dbUser = await prisma.user.findUnique({
          where: { id: user.id },
        });
        if (dbUser) {
          token.id = dbUser.id;
          token.slug = dbUser.slug;
          token.robloxUsername = dbUser.robloxUsername;
          token.displayName = dbUser.displayName;
          token.avatarUrl = dbUser.avatarUrl;
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.slug = token.slug as string | undefined;
        session.user.robloxUsername = token.robloxUsername as string | undefined;
        session.user.displayName = token.displayName as string | undefined;
        session.user.avatarUrl = token.avatarUrl as string | undefined;
      }
      return session;
    },
  },
  trustHost: true,
  debug: process.env.NODE_ENV === "development",
};

if (!process.env.AUTH_URL && !process.env.NEXTAUTH_URL) {
  process.env.AUTH_URL = getAppUrl();
}

export const { handlers, auth, signIn, signOut } = NextAuth(authConfig);
