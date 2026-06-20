import { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      slug?: string;
      robloxUsername?: string;
      displayName?: string;
      avatarUrl?: string;
      role?: string;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    slug?: string;
    robloxUsername?: string;
    displayName?: string;
    avatarUrl?: string;
    role?: string;
  }
}
