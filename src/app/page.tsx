import { HeroSection } from "@/components/landing/HeroSection";
import { FeaturedProfiles } from "@/components/landing/FeaturedProfiles";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { AboutSection } from "@/components/landing/AboutSection";
import { Footer } from "@/components/landing/Footer";
import { MobileNav } from "@/components/layout/MobileNav";
import { HomeScrollHandler } from "@/components/landing/HomeScrollHandler";
import { getHeroGame } from "@/lib/hero-game";

// Rebuilt at most every 2 minutes instead of on every visit (the hero game rotates on that cadence).
export const revalidate = 120;

export default async function HomePage() {
  const heroGame = await getHeroGame();

  return (
    <main className="min-h-screen pb-16 sm:pb-0">
      <HomeScrollHandler />
      <HeroSection heroGame={heroGame} />
      <FeaturedProfiles />
      <HowItWorks />
      <AboutSection />
      <Footer />
      <MobileNav />
    </main>
  );
}
