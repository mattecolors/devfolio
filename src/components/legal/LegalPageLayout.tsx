import Link from "next/link";
import { Navbar } from "@/components/landing/Navbar";
import { Footer } from "@/components/landing/Footer";
import { MobileNav } from "@/components/layout/MobileNav";

interface LegalPageLayoutProps {
  title: string;
  lastUpdated: string;
  children: React.ReactNode;
}

export function LegalPageLayout({
  title,
  lastUpdated,
  children,
}: LegalPageLayoutProps) {
  return (
    <main className="min-h-screen pb-16 sm:pb-0 bg-surface">
      <Navbar />

      <article className="max-w-3xl mx-auto px-4 sm:px-6 pt-24 pb-16">
        <header className="mb-10 pb-8 border-b border-line">
          <p className="text-[11px] uppercase tracking-[0.2em] text-content-3 mb-3">
            Legal
          </p>
          <h1 className="font-display font-bold text-3xl sm:text-4xl text-content-1">
            {title}
          </h1>
          <p className="mt-3 text-sm text-content-3">
            Last updated: {lastUpdated}
          </p>
        </header>

        <div className="legal-prose space-y-8 text-[15px] text-content-2 leading-[1.75]">
          {children}
        </div>

        <footer className="mt-14 pt-8 border-t border-line flex flex-wrap gap-4 text-sm text-content-3">
          <Link href="/" className="hover:text-content-1 transition-colors">
            ← Home
          </Link>
          <Link
            href="/privacy"
            className="hover:text-content-1 transition-colors"
          >
            Privacy Policy
          </Link>
          <Link href="/terms" className="hover:text-content-1 transition-colors">
            Terms of Service
          </Link>
        </footer>
      </article>

      <Footer />
      <MobileNav />
    </main>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h2 className="font-display font-semibold text-lg text-content-1 mb-3">
        {title}
      </h2>
      {children}
    </section>
  );
}

export { Section };
