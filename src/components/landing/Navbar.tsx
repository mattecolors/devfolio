"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { AuthNavActions } from "@/components/auth/AuthNavActions";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { NavHowItWorks } from "@/components/landing/NavLinks";

const linkClass =
  "hover:text-content-1 transition-colors duration-150";

export function Navbar() {
  const { data: session } = useSession();

  return (
    <nav className="fixed top-0 inset-x-0 z-50 h-14 bg-surface-raised/95 border-b border-line backdrop-blur-sm">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-full flex items-center justify-between">
        <Link
          href="/"
          className="font-display font-bold text-content-1 text-[15px] tracking-tight"
        >
          DevFolio
        </Link>

        <div className="hidden sm:flex items-center gap-8 text-sm text-content-2">
          <Link href="/explore" className={linkClass}>
            Explore
          </Link>
          <NavHowItWorks className={linkClass} />
          {session?.user && (
            <Link href="/dashboard" className={linkClass}>
              Dashboard
            </Link>
          )}
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <AuthNavActions />
        </div>
      </div>
    </nav>
  );
}
