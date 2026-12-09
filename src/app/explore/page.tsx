import { Suspense } from "react";
import Link from "next/link";
import { MobileNav } from "@/components/layout/MobileNav";
import { ExploreClient } from "@/components/explore/ExploreClient";
import { Footer } from "@/components/landing/Footer";
import { PageHeader } from "@/components/ui/PageHeader";
import { getFeaturedDevelopers } from "@/lib/featured-developers";

export default async function ExplorePage() {
  const featured = await getFeaturedDevelopers();

  return (
    <main className="min-h-screen pb-24 sm:pb-0 bg-surface">
      <PageHeader
        eyebrow="Explore"
        title={
          <>
            Find the people behind
            <br />
            <span className="text-gradient-accent">the games you play.</span>
          </>
        }
        subtitle="Browse public Roblox developer portfolios, or preview any creator before you claim your own."
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <Suspense fallback={<div className="h-64 rounded-2xl skeleton" />}>
          <ExploreClient featured={featured} />
        </Suspense>

        <div className="mt-16 flex flex-col sm:flex-row items-center justify-between gap-4 rounded-2xl border border-line bg-surface-raised px-6 py-5">
          <p className="text-content-2 text-[15px]">Don&apos;t see yourself here?</p>
          <Link
            href="/claim"
            className="h-11 px-5 inline-flex items-center rounded-full bg-accent text-accent-text text-sm font-medium hover:bg-accent-hover transition-colors"
          >
            Claim your DevFolio →
          </Link>
        </div>
      </div>

      <Footer />
      <MobileNav />
    </main>
  );
}
