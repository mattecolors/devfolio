import Link from "next/link";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { FeaturedProfileCard } from "@/components/landing/FeaturedProfileCard";
import { Reveal } from "@/components/ui/Reveal";
import { getFeaturedDevelopers } from "@/lib/featured-developers";

export async function FeaturedProfiles() {
  const profiles = await getFeaturedDevelopers(3);

  return (
    <section className="py-16 sm:py-24 px-4 sm:px-6 border-b border-line">
      <div className="max-w-6xl mx-auto">
        <Reveal className="flex flex-wrap items-end justify-between gap-4 mb-10">
          <div>
            <SectionLabel>Featured developers</SectionLabel>
            <h2 className="font-display font-semibold text-content-1 tracking-[-0.035em] leading-[1.05] text-[clamp(2rem,4.2vw,3.25rem)]">
              Built by developers like you
            </h2>
          </div>
          <Link
            href="/explore"
            className="h-10 px-4 inline-flex items-center rounded-full border border-line text-sm text-content-2 hover:text-content-1 hover:border-content-3 transition-colors"
          >
            Explore all portfolios →
          </Link>
        </Reveal>

        <div className="grid sm:grid-cols-3 gap-4">
          {profiles.map((profile, i) => (
            <Reveal key={profile.username} delay={i * 0.08}>
              <FeaturedProfileCard profile={profile} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
