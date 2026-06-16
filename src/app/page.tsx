import { Navbar } from "@/components/landing/Navbar";
import { HeroSection } from "@/components/landing/HeroSection";
import { StatTicker } from "@/components/landing/StatTicker";
import { BentoGrid } from "@/components/landing/BentoGrid";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { CTASection } from "@/components/landing/CTASection";
import { Footer } from "@/components/landing/Footer";
import { MobileNav } from "@/components/layout/MobileNav";

export default function HomePage() {
  return (
    <main className="noise-bg min-h-screen pb-16 sm:pb-0">
      <Navbar />
      <HeroSection />
      <StatTicker />
      <BentoGrid />
      <HowItWorks />
      <CTASection />
      <Footer />
      <MobileNav />
    </main>
  );
}
