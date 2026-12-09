"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { LayoutDashboard, Gamepad2, Palette, Settings } from "lucide-react";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/games", label: "My Games", icon: Gamepad2 },
  { href: "/dashboard/customize", label: "Customize", icon: Palette },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

function isActive(pathname: string, href: string) {
  return pathname === href || (href !== "/dashboard" && pathname.startsWith(href));
}

export function DashboardNav() {
  const pathname = usePathname();

  return (
    <>
      <nav className="hidden lg:flex flex-col gap-1 w-56 shrink-0 sticky top-24 self-start">
        <p className="px-3 mb-2 text-[11px] uppercase tracking-[0.2em] text-content-3">Dashboard</p>
        {NAV_ITEMS.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "relative flex items-center gap-2.5 px-3 h-10 rounded-xl text-sm transition-colors duration-200",
                active ? "text-content-1 font-medium" : "text-content-2 hover:text-content-1 hover:bg-surface-subtle"
              )}
            >
              {active && (
                <motion.span
                  layoutId="dash-nav"
                  className="absolute inset-0 rounded-xl bg-accent-subtle border border-[color-mix(in_srgb,var(--accent)_30%,transparent)]"
                  transition={{ type: "spring", stiffness: 420, damping: 36 }}
                />
              )}
              <item.icon size={16} className={cn("relative", active && "text-accent")} />
              <span className="relative">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <nav className="lg:hidden fixed bottom-3 inset-x-3 z-50 rounded-2xl glass border border-line px-2 py-1.5 flex justify-around shadow-[0_16px_40px_-16px_rgba(0,0,0,0.5)]">
        {NAV_ITEMS.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "relative flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl text-[10px] transition-colors",
                active ? "text-accent" : "text-content-3"
              )}
            >
              {active && (
                <motion.span
                  layoutId="dash-nav-m"
                  className="absolute inset-0 rounded-xl bg-accent-subtle"
                  transition={{ type: "spring", stiffness: 420, damping: 36 }}
                />
              )}
              <item.icon size={18} className="relative" />
              <span className="relative">{item.label.split(" ")[0]}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
