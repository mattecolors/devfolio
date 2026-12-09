"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { AuthNavActions } from "@/components/auth/AuthNavActions";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { NavHowItWorks } from "@/components/landing/NavLinks";
import { Wordmark } from "@/components/ui/LogoMark";
import { cn } from "@/lib/utils";

const linkClass =
  "relative px-3 py-1.5 rounded-full text-content-2 hover:text-content-1 hover:bg-surface-subtle transition-colors duration-200";

export function Navbar() {
  const { data: session } = useSession();
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const active = (href: string) => pathname.startsWith(href);

  return (
    <nav className="fixed top-0 inset-x-0 z-50 h-14 pointer-events-none">
      <div
        className={cn(
          "absolute inset-0 glass border-b border-[var(--border-subtle)] transition-opacity duration-500",
          scrolled ? "opacity-0" : "opacity-100"
        )}
        style={{ background: "color-mix(in srgb, var(--bg) 55%, transparent)" }}
        aria-hidden
      />
      <div
        className={cn(
          "relative pointer-events-auto mx-auto h-full grid grid-cols-[1fr_auto] sm:grid-cols-[1fr_auto_1fr] items-center rounded-full border transition-[max-width,margin,height,padding,background-color,border-color,box-shadow] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]",
          scrolled
            ? "max-w-4xl mt-2 h-12 px-2 pl-4 glass border-line shadow-[0_10px_40px_-18px_rgba(0,0,0,0.45)]"
            : "max-w-6xl px-4 sm:px-6 border-transparent shadow-none"
        )}
      >
        <Link href="/" className="flex items-center justify-self-start" aria-label="DevFolio home">
          <Wordmark />
        </Link>

        <div className="hidden sm:flex items-center gap-1 text-sm">
          <Link href="/explore" className={cn(linkClass, active("/explore") && "text-content-1 bg-surface-subtle")}>
            Explore
          </Link>
          <NavHowItWorks className={linkClass} />
          {session?.user && (
            <Link href="/dashboard" className={cn(linkClass, active("/dashboard") && "text-content-1 bg-surface-subtle")}>
              Dashboard
            </Link>
          )}
        </div>

        <div className="flex items-center gap-1.5 justify-self-end">
          <ThemeToggle />
          <AuthNavActions />
        </div>
      </div>
    </nav>
  );
}
