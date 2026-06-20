"use client";

import { SessionProvider } from "next-auth/react";
import { SessionRefresher } from "@/components/auth/SessionRefresher";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider refetchOnWindowFocus={true} refetchInterval={0}>
      <SessionRefresher />
      {children}
    </SessionProvider>
  );
}
