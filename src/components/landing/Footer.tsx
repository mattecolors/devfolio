import Link from "next/link";

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-line bg-surface-raised">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between text-sm text-content-3">
        <span className="font-display font-bold text-content-2">DevFolio</span>

        <div className="hidden sm:flex items-center gap-6">
          <Link href="/explore" className="hover:text-content-2 transition-colors">
            Explore
          </Link>
          <Link href="/#get-started" className="hover:text-content-2 transition-colors">
            Preview
          </Link>
          <Link href="#how-it-works" className="hover:text-content-2 transition-colors">
            How it works
          </Link>
        </div>

        <span>© {year} DevFolio</span>
      </div>
    </footer>
  );
}
