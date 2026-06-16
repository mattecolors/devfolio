import Link from "next/link";
import { Navbar } from "@/components/landing/Navbar";
import { MobileNav } from "@/components/layout/MobileNav";

export default function ExplorePage() {
  return (
    <main className="noise-bg min-h-screen pb-16 sm:pb-0">
      <Navbar />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-24 pb-12">
        <h1 className="font-display text-3xl font-bold text-slate-100">
          Explore
        </h1>
        <p className="mt-2 text-slate-400">
          Browse featured Roblox developer portfolios
        </p>

        <div className="mt-12 card-default p-12 text-center">
          <p className="text-slate-400 mb-2">Coming in Phase 2</p>
          <p className="text-sm text-slate-600 mb-6">
            Featured profiles, search, filters, and rising developers
          </p>
          <Link
            href="/preview"
            className="text-teal hover:text-teal-400 transition-colors text-sm"
          >
            Preview your portfolio instead →
          </Link>
        </div>
      </div>

      <MobileNav />
    </main>
  );
}
