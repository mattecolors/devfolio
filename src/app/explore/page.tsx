import Link from "next/link";
import { Navbar } from "@/components/landing/Navbar";
import { MobileNav } from "@/components/layout/MobileNav";

export default function ExplorePage() {
  return (
    <main className="min-h-screen pb-16 sm:pb-0 bg-surface">
      <Navbar />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-24 pb-12">
        <h1 className="font-display font-bold text-section text-content-1">
          Explore
        </h1>
        <p className="mt-2 text-content-2 text-[15px]">
          Browse featured Roblox developer portfolios
        </p>

        <div className="mt-12 surface-card rounded-xl p-12 text-center">
          <p className="text-content-2 mb-2">Coming soon</p>
          <p className="text-sm text-content-3 mb-6">
            Featured profiles, search, and filters
          </p>
          <Link
            href="/#get-started"
            className="text-sm text-accent hover:opacity-80 transition-opacity"
          >
            Preview your portfolio instead →
          </Link>
        </div>
      </div>

      <MobileNav />
    </main>
  );
}
