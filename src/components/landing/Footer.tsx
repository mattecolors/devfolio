import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-white/[0.04] py-8 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-600">
        <div className="flex items-center gap-2">
          <span className="font-display font-semibold text-slate-400">
            DevFolio
          </span>
          <span>·</span>
          <span>Not affiliated with Roblox Corporation</span>
        </div>
        <div className="flex items-center gap-6">
          <Link href="/explore" className="hover:text-slate-400 transition-colors">
            Explore
          </Link>
          <Link href="/preview" className="hover:text-slate-400 transition-colors">
            Preview
          </Link>
        </div>
      </div>
    </footer>
  );
}
