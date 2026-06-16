"use client";

import Link from "next/link";
import { Button } from "@/components/ui/Button";

export function Navbar() {
  return (
    <nav className="fixed top-0 inset-x-0 z-50 glass-strong">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 group">
          <div className="w-7 h-7 rounded-lg bg-teal/15 border border-teal/25 flex items-center justify-center">
            <span className="text-teal font-mono text-xs font-bold">DF</span>
          </div>
          <span className="font-display font-semibold text-slate-100 group-hover:text-teal transition-colors">
            DevFolio
          </span>
        </Link>

        <div className="hidden sm:flex items-center gap-6 text-sm text-slate-400">
          <Link href="/explore" className="hover:text-slate-200 transition-colors">
            Explore
          </Link>
          <Link href="#how-it-works" className="hover:text-slate-200 transition-colors">
            How it works
          </Link>
        </div>

        <Link href="/preview">
          <Button size="sm">Get started</Button>
        </Link>
      </div>
    </nav>
  );
}
