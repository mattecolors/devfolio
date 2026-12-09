"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { signOut, useSession } from "next-auth/react";
import {
  ChevronDown,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Palette,
  Settings,
  Shield,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { profilePath } from "@/lib/profile-path";

function initials(name: string) {
  return name
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function UserMenu({ compact = false }: { compact?: boolean }) {
  const { data: session } = useSession();
  const [open, setOpen] = useState(false);
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  const user = session?.user;
  const displayName = user
    ? (user.displayName ?? user.name ?? user.robloxUsername ?? "Account")
    : "";
  const avatarUrl = user?.avatarUrl ?? user?.image ?? null;
  const showAvatar = avatarUrl && failedAvatarUrl !== avatarUrl;
  const profileHref = user?.slug
    ? profilePath(user.slug)
    : user?.robloxUsername
      ? profilePath(user.robloxUsername)
      : "/dashboard";

  useEffect(() => {
    if (!open) return;
    const handleClick = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  if (!user) return null;

  const menuItems = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: profileHref, label: user.slug ? `@${user.slug}` : "Your page", icon: ExternalLink },
    { href: "/dashboard/customize", label: "Customize", icon: Palette },
    { href: "/dashboard/settings", label: "Settings", icon: Settings },
    ...(user.role === "moderator" || user.role === "owner"
      ? [{ href: "/admin", label: "Admin", icon: Shield }]
      : []),
  ];

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="menu"
        className={cn(
          "inline-flex items-center gap-2 rounded-xl border border-line bg-surface-raised hover:bg-surface-subtle transition-colors",
          compact ? "h-9 px-2" : "h-9 pl-1.5 pr-2.5"
        )}
      >
        <span className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full overflow-hidden bg-surface-subtle border border-line">
          {showAvatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatarUrl}
              alt=""
              className="h-full w-full object-cover"
              onError={() => setFailedAvatarUrl(avatarUrl)}
            />
          ) : (
            <span className="text-[10px] font-medium text-content-2">
              {initials(displayName)}
            </span>
          )}
        </span>
        {!compact && (
          <span className="hidden sm:inline max-w-[8rem] truncate text-sm text-content-1">
            {displayName}
          </span>
        )}
        <ChevronDown
          size={14}
          className={cn(
            "shrink-0 text-content-3 transition-transform",
            open && "rotate-180"
          )}
        />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-2 w-60 rounded-2xl border border-line glass shadow-[0_24px_60px_-20px_rgba(0,0,0,0.55)] p-1.5 origin-top-right df-rise"
        >
          <div className="px-3 py-2.5 border-b border-line mb-1.5">
            <p className="text-sm font-medium text-content-1 truncate">
              {displayName}
            </p>
            {user.robloxUsername && (
              <p className="text-xs text-content-3 truncate">
                @{user.robloxUsername}
              </p>
            )}
          </div>

          {menuItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-3 h-9 rounded-xl text-sm text-content-2 hover:text-content-1 hover:bg-surface-subtle transition-colors"
            >
              <item.icon size={15} className="shrink-0 text-content-3" />
              {item.label}
            </Link>
          ))}

          <div className="mt-1 border-t border-line pt-1">
            <button
              type="button"
              role="menuitem"
              onClick={() => signOut({ callbackUrl: "/" })}
              className="flex w-full items-center gap-2.5 px-3 h-9 rounded-xl text-sm text-content-2 hover:text-content-1 hover:bg-surface-subtle transition-colors"
            >
              <LogOut size={15} className="shrink-0 text-content-3" />
              Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
