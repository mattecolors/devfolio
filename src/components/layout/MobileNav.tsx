"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Search, Eye } from "lucide-react";
import { cn } from "@/lib/utils";
import { scrollToGetStarted } from "@/components/landing/NavLinks";

export function MobileNav() {
  const pathname = usePathname();

  if (pathname.startsWith("/preview/") || pathname.startsWith("/users/")) {
    return null;
  }

  const items = [
    { href: "/", label: "Home", icon: Home, onClick: undefined },
    { href: "/explore", label: "Explore", icon: Search, onClick: undefined },
    {
      href: "/#get-started",
      label: "Preview",
      icon: Eye,
      onClick: pathname === "/" ? scrollToGetStarted : undefined,
    },
  ];

  return (
    <nav className="fixed bottom-3 inset-x-3 z-50 sm:hidden rounded-2xl glass border border-line shadow-[0_16px_40px_-16px_rgba(0,0,0,0.5)]">
      <div className="flex items-center justify-around h-14">
        {items.map((item) => {
          const active =
            item.href === "/"
              ? pathname === "/"
              : item.href === "/explore"
                ? pathname.startsWith("/explore")
                : false;
          const Icon = item.icon;

          if (item.onClick) {
            return (
              <button
                key={item.label}
                type="button"
                onClick={item.onClick}
                className={cn(
                  "flex flex-col items-center justify-center gap-0.5 tap-target px-6 transition-colors duration-150",
                  "text-content-3"
                )}
              >
                <Icon size={20} strokeWidth={1.75} />
                <span className="text-[10px] font-medium">{item.label}</span>
              </button>
            );
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 tap-target px-6 transition-colors duration-150",
                active ? "text-content-1" : "text-content-3"
              )}
            >
              <Icon size={20} strokeWidth={1.75} />
              <span className="text-[10px] font-medium">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
