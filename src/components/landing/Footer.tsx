import Link from "next/link";

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-line bg-surface-raised">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-sm text-content-3">
        <span className="font-display font-bold text-content-2">DevFolio</span>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <Link href="/explore" className="hover:text-content-2 transition-colors">
            Explore
          </Link>
          <Link href="/#get-started" className="hover:text-content-2 transition-colors">
            Preview
          </Link>
          <Link href="#how-it-works" className="hover:text-content-2 transition-colors">
            How it works
          </Link>
          <Link href="/#about" className="hover:text-content-2 transition-colors">
            About
          </Link>
          <Link href="/privacy" className="hover:text-content-2 transition-colors">
            Privacy
          </Link>
          <Link href="/terms" className="hover:text-content-2 transition-colors">
            Terms
          </Link>
        </div>

        <span className="shrink-0">© {year} DevFolio</span>
      </div>
    </footer>
  );
}
