import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { Reveal } from "@/components/ui/Reveal";
import { APP_DOMAIN } from "@/lib/app-url";

const POINTS = [
  { title: "Live stats", body: "Visits, players and ratings pulled straight from Roblox." },
  { title: "Verified credits", body: "Group contributions confirmed, so your work is really yours." },
  { title: "One link", body: "A clean page you actually want to put in your bio." },
];

export function AboutSection() {
  return (
    <section id="about" className="relative py-16 sm:py-24 px-4 sm:px-6 scroll-mt-16">
      <div className="max-w-6xl mx-auto">
        <Reveal>
          <div className="relative overflow-hidden rounded-[28px] border border-line bg-surface-raised px-6 py-12 sm:px-12 sm:py-16">
            <div
              className="absolute -right-40 -top-40 w-[620px] h-[620px] rounded-full pointer-events-none"
              style={{ background: "radial-gradient(closest-side, var(--glow), transparent)" }}
              aria-hidden
            />
            <div className="absolute inset-0 blueprint opacity-70 pointer-events-none" aria-hidden />

            <div className="relative grid lg:grid-cols-[1.2fr_1fr] gap-10 items-end">
              <div>
                <SectionLabel>About</SectionLabel>
                <h2 className="font-display font-semibold text-content-1 tracking-[-0.04em] leading-[1.02] text-[clamp(2.2rem,5vw,4rem)]">
                  Built for Roblox developers,
                  <br />
                  <span className="text-gradient-accent">by Roblox developers.</span>
                </h2>
                <p className="mt-5 max-w-lg text-[15.5px] text-content-2 leading-relaxed">
                  DevFolio turns your public Roblox work into a shareable profile. Preview any username instantly, or claim yours at{" "}
                  <span className="font-mono text-accent">{APP_DOMAIN}</span>.
                </p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <Link
                    href="/claim"
                    className="h-12 px-6 inline-flex items-center gap-2 rounded-full bg-accent text-accent-text text-[15px] font-medium hover:bg-accent-hover active:scale-[0.97] transition-all shadow-[0_14px_40px_-14px_var(--glow)]"
                  >
                    Claim your page <ArrowRight size={16} />
                  </Link>
                  <Link
                    href="/explore"
                    className="h-12 px-6 inline-flex items-center rounded-full border border-line text-[15px] text-content-1 hover:bg-surface-subtle transition-colors"
                  >
                    Explore portfolios
                  </Link>
                </div>
              </div>

              <div className="grid gap-3">
                {POINTS.map((p, i) => (
                  <Reveal key={p.title} delay={0.1 + i * 0.08}>
                    <div className="rounded-2xl border border-line bg-[color-mix(in_srgb,var(--bg)_70%,transparent)] backdrop-blur px-5 py-4">
                      <div className="flex items-center gap-2 text-[15px] font-semibold text-content-1">
                        <span className="font-mono text-[11px] text-accent">0{i + 1}</span>
                        {p.title}
                      </div>
                      <p className="mt-1 text-[14px] text-content-2">{p.body}</p>
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
