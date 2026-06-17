import type { Metadata } from "next";
import { LegalPageLayout, Section } from "@/components/legal/LegalPageLayout";
import { APP_DOMAIN } from "@/lib/app-url";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How DevFolio collects, uses, and protects your data.",
};

const LAST_UPDATED = "June 17, 2026";
const CONTACT_EMAIL = "hello@devfolio.lol";

export default function PrivacyPage() {
  return (
    <LegalPageLayout title="Privacy Policy" lastUpdated={LAST_UPDATED}>
      <p>
        DevFolio ({APP_DOMAIN}) helps Roblox developers showcase their public
        game work. This policy explains what information we collect, how we use
        it, and the choices you have.
      </p>

      <Section title="Information we collect">
        <p>When you use DevFolio, we may collect:</p>
        <ul className="list-disc pl-5 mt-2 space-y-1.5">
          <li>
            <strong className="text-content-1">Roblox account data</strong> —
            username, user ID, display name, and avatar URL (via Roblox OAuth or
            public Roblox APIs)
          </li>
          <li>
            <strong className="text-content-1">Public game statistics</strong>{" "}
            — visits, ratings, concurrent players, thumbnails, and related
            metadata sourced from Roblox&apos;s public APIs
          </li>
          <li>
            <strong className="text-content-1">Group membership data</strong> —
            used only to verify legitimate game contributions through groups you
            belong to; we do not display private group data beyond what is
            required for verification
          </li>
          <li>
            <strong className="text-content-1">Profile content you add</strong>{" "}
            — bio, tagline, theme preferences, and other customization you
            choose to publish
          </li>
          <li>
            <strong className="text-content-1">Usage data</strong> — basic
            technical logs (e.g. page views, errors) needed to operate and
            improve the service
          </li>
        </ul>
      </Section>

      <Section title="How we use your information">
        <p>We use collected data to:</p>
        <ul className="list-disc pl-5 mt-2 space-y-1.5">
          <li>Generate and display your public portfolio page</li>
          <li>Verify that showcased games reflect your real contributions</li>
          <li>Authenticate your account and keep you signed in</li>
          <li>Maintain, secure, and improve DevFolio</li>
        </ul>
        <p className="mt-3">
          We do not use your data for advertising profiles or sell personal
          information to data brokers.
        </p>
      </Section>

      <Section title="What we do not collect">
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            <strong className="text-content-1">Roblox passwords</strong> —
            authentication happens through Roblox OAuth or a one-time bio
            verification code; DevFolio never sees your Roblox credentials
          </li>
          <li>Payment or billing information (DevFolio is free to use)</li>
          <li>Private Roblox messages or non-public account data</li>
        </ul>
      </Section>

      <Section title="Data sharing">
        <p>
          We do not sell your personal information. We share data only as
          needed to run the service, including with:
        </p>
        <ul className="list-disc pl-5 mt-2 space-y-1.5">
          <li>
            <strong className="text-content-1">Roblox</strong> — to fetch public
            profile and game data you choose to display
          </li>
          <li>
            <strong className="text-content-1">Infrastructure providers</strong>{" "}
            — hosting, database, and caching services that store and deliver
            DevFolio under our direction
          </li>
        </ul>
        <p className="mt-3">
          Your public portfolio is visible to anyone who visits your profile
          URL, by design.
        </p>
      </Section>

      <Section title="Your choices and control">
        <p>
          You can update your bio, theme, and visible games from the dashboard.
          You may delete your account and associated stored data at any time from{" "}
          <strong className="text-content-1">Dashboard → Settings</strong>.
          Deletion removes your DevFolio profile and stored customization; it
          does not delete your Roblox account.
        </p>
      </Section>

      <Section title="Cookies">
        <p>
          DevFolio uses essential session cookies for authentication only. We do
          not use third-party advertising cookies.
        </p>
      </Section>

      <Section title="Children">
        <p>
          DevFolio is intended for Roblox developers. If you believe a child has
          provided personal information without appropriate consent, contact us
          and we will take steps to remove it.
        </p>
      </Section>

      <Section title="Changes to this policy">
        <p>
          We may update this Privacy Policy from time to time. We will revise the
          &quot;Last updated&quot; date above when changes are posted.
        </p>
      </Section>

      <Section title="Contact">
        <p>
          Questions about privacy? Email{" "}
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="text-accent hover:underline"
          >
            {CONTACT_EMAIL}
          </a>
          .
        </p>
      </Section>
    </LegalPageLayout>
  );
}
