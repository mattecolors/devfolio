import Link from "next/link";
import { Wordmark } from "@/components/ui/LogoMark";

const COLS = [
  {
    title: "Product",
    links: [
      { href: "/explore", label: "Explore" },
      { href: "/#get-started", label: "Preview a profile" },
      { href: "/claim", label: "Claim your page" },
    ],
  },
  {
    title: "Learn",
    links: [
      { href: "/#how-it-works", label: "How it works" },
      { href: "/#about", label: "About" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/privacy", label: "Privacy" },
      { href: "/terms", label: "Terms" },
    ],
  },
];

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="relative border-t border-line bg-surface-raised overflow-hidden">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 pb-8">
        <div className="grid gap-10 sm:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div>
            <Wordmark />
            <p className="mt-3 max-w-xs text-sm text-content-3 leading-relaxed">
              The portfolio platform for Roblox developers.
            </p>
          </div>
          {COLS.map((c) => (
            <div key={c.title}>
              <div className="text-[11px] uppercase tracking-[0.2em] text-content-3 mb-3">{c.title}</div>
              <ul className="space-y-2">
                {c.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="text-sm text-content-2 hover:text-content-1 transition-colors">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 pt-6 border-t border-line flex flex-wrap items-center justify-between gap-3 text-[13px] text-content-3">
          <span>© {year} DevFolio</span>
          <span>Not affiliated with Roblox Corporation.</span>
        </div>
      </div>

      <div
        className="pointer-events-none select-none font-display font-semibold tracking-[-0.06em] leading-[0.8] text-center text-[22vw] -mb-[3vw]"
        style={{ color: "color-mix(in srgb, var(--text-1) 4%, transparent)" }}
        aria-hidden
      >
        DevFolio
      </div>
    </footer>
  );
}
