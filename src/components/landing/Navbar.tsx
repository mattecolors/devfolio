"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { NavHowItWorks } from "@/components/landing/NavLinks";

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <nav
      className={cn(
        "fixed top-0 inset-x-0 z-50 h-14 transition-all duration-200",
        scrolled
          ? "bg-surface-raised/90 border-b border-line backdrop-blur-sm"
          : "bg-transparent border-b border-transparent"
      )}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-full flex items-center justify-between">
        <Link
          href="/"
          className="font-display font-bold text-content-1 text-[15px] tracking-tight"
        >
          DevFolio
        </Link>

        <div className="hidden sm:flex items-center gap-8 text-sm text-content-2">
          <Link
            href="/explore"
            className="hover:text-content-1 transition-colors duration-150"
          >
            Explore
          </Link>
          <NavHowItWorks className="hover:text-content-1 transition-colors duration-150" />
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link href="/login">
            <Button size="sm">Get started</Button>
          </Link>
        </div>
      </div>
    </nav>
  );
}
