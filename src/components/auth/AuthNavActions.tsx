"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { Button } from "@/components/ui/Button";
import { UserMenu } from "@/components/auth/UserMenu";

export function AuthNavActions() {
  const { data: session, status } = useSession();

  if (status === "loading") {
    return (
      <div
        className="h-9 w-[5.5rem] rounded-lg bg-surface-subtle animate-pulse"
        aria-hidden
      />
    );
  }

  if (session?.user) {
    return <UserMenu />;
  }

  return (
    <Link href="/claim">
      <Button size="sm">Get started</Button>
    </Link>
  );
}
