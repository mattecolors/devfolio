import type { NextAuthConfig } from "next-auth";
import NextAuth from "next-auth";

/**
 * Edge-safe auth config — no Prisma or other Node-only imports in this file
 * or its import chain. Middleware must use edgeAuth from here only.
 */
export const authConfig = {
  secret: process.env.AUTH_SECRET,
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60,
    updateAge: 24 * 60 * 60,
  },
  pages: {
    signIn: "/login",
  },
  providers: [],
  callbacks: {
    async jwt({ token }) {
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.slug = token.slug as string | undefined;
        session.user.robloxUsername = token.robloxUsername as string | undefined;
        session.user.displayName = token.displayName as string | undefined;
        session.user.avatarUrl = token.avatarUrl as string | undefined;
        session.user.role = token.role as string | undefined;
      }
      return session;
    },
  },
  trustHost: true,
} satisfies NextAuthConfig;

export const { auth: edgeAuth } = NextAuth(authConfig);
