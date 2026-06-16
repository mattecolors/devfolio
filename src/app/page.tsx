import { Navbar } from "@/components/landing/Navbar";
import { HeroSection } from "@/components/landing/HeroSection";
import { StatTicker } from "@/components/landing/StatTicker";
import { FeaturedProfiles } from "@/components/landing/FeaturedProfiles";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { Footer } from "@/components/landing/Footer";
import { MobileNav } from "@/components/layout/MobileNav";
import { HomeScrollHandler } from "@/components/landing/HomeScrollHandler";

export default function HomePage() {
  return (
    <main className="min-h-screen pb-16 sm:pb-0">
      <HomeScrollHandler />
      <Navbar />
      <HeroSection />
      <StatTicker />
      <FeaturedProfiles />
      <HowItWorks />
      <Footer />
      <MobileNav />
    </main>
  );
}
