import { HeroSection } from "@/components/landing/HeroSection";
import { StatTicker } from "@/components/landing/StatTicker";
import { FeaturedProfiles } from "@/components/landing/FeaturedProfiles";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { AboutSection } from "@/components/landing/AboutSection";
import { Footer } from "@/components/landing/Footer";
import { MobileNav } from "@/components/layout/MobileNav";
import { HomeScrollHandler } from "@/components/landing/HomeScrollHandler";
import { getHeroGame } from "@/lib/hero-game";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const heroGame = await getHeroGame();

  return (
    <main className="min-h-screen pb-16 sm:pb-0">
      <HomeScrollHandler />
      <HeroSection heroGame={heroGame} />
      <StatTicker />
      <FeaturedProfiles />
      <HowItWorks />
      <AboutSection />
      <Footer />
      <MobileNav />
    </main>
  );
}
