import Link from "next/link";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { APP_DOMAIN } from "@/lib/app-url";

export function AboutSection() {
  return (
    <section
      id="about"
      className="relative py-10 sm:py-12 px-4 sm:px-6 border-b border-line"
    >
      <div className="max-w-3xl mx-auto text-center">
        <SectionLabel>About</SectionLabel>
        <h2 className="font-display font-bold text-section text-content-1 mb-4">
          Built for Roblox developers
        </h2>
        <p className="text-[15px] text-content-2 leading-[1.75]">
          DevFolio is a portfolio platform that turns your public Roblox game
          work into a shareable profile — live stats, verified group
          contributions, and a page you actually want to link in your bio.
        </p>
        <p className="mt-4 text-[15px] text-content-2 leading-[1.75]">
          Preview any username instantly, or claim your page at{" "}
          <Link
            href="/"
            className="font-mono text-accent hover:underline"
          >
            {APP_DOMAIN}
          </Link>
          .
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-4 text-sm">
          <Link
            href="/explore"
            className="text-content-2 hover:text-content-1 transition-colors"
          >
            Explore portfolios →
          </Link>
          <Link
            href="/claim"
            className="text-content-2 hover:text-content-1 transition-colors"
          >
            Claim your page →
          </Link>
        </div>
      </div>
    </section>
  );
}
