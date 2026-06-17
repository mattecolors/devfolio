import { SectionLabel } from "@/components/ui/SectionLabel";
import { FeaturedProfileCard } from "@/components/landing/FeaturedProfileCard";
import { getFeaturedDevelopers } from "@/lib/featured-developers";

export async function FeaturedProfiles() {
  const profiles = await getFeaturedDevelopers(3);

  return (
    <section className="py-10 sm:py-12 px-4 sm:px-6 border-b border-line">
      <div className="max-w-5xl mx-auto">
        <SectionLabel>Featured developers</SectionLabel>
        <h2 className="font-display font-bold text-section text-content-1 mb-8">
          Built by developers like you
        </h2>

        <div className="grid sm:grid-cols-3 gap-4">
          {profiles.map((profile) => (
            <FeaturedProfileCard key={profile.username} profile={profile} />
          ))}
        </div>
      </div>
    </section>
  );
}
