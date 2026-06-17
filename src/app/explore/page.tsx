import { Suspense } from "react";
import Link from "next/link";
import { Navbar } from "@/components/landing/Navbar";
import { MobileNav } from "@/components/layout/MobileNav";
import { ExploreClient } from "@/components/explore/ExploreClient";
import { Footer } from "@/components/landing/Footer";
import { getFeaturedDevelopers } from "@/lib/featured-developers";

export default async function ExplorePage() {
  const featured = await getFeaturedDevelopers();

  return (
    <main className="min-h-screen pb-16 sm:pb-0 bg-surface">
      <Navbar />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-24 pb-12">
        <h1 className="font-display font-bold text-section text-content-1">
          Explore
        </h1>
        <p className="mt-2 text-content-2 text-[15px] mb-8">
          Browse public Roblox developer portfolios
        </p>

        <Suspense fallback={<p className="text-content-3">Loading...</p>}>
          <ExploreClient featured={featured} />
        </Suspense>

        <p className="mt-12 text-center text-sm text-content-3">
          Don&apos;t see yourself?{" "}
          <Link href="/claim" className="text-accent hover:underline">
            Claim your DevFolio →
          </Link>
        </p>
      </div>

      <Footer />
      <MobileNav />
    </main>
  );
}
