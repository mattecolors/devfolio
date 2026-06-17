import type { Metadata } from "next";
import { LegalPageLayout, Section } from "@/components/legal/LegalPageLayout";
import { APP_DOMAIN } from "@/lib/app-url";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Terms and conditions for using DevFolio.",
};

const LAST_UPDATED = "June 17, 2026";
const CONTACT_EMAIL = "hello@devfolio.lol";

export default function TermsPage() {
  return (
    <LegalPageLayout title="Terms of Service" lastUpdated={LAST_UPDATED}>
      <p>
        These Terms of Service (&quot;Terms&quot;) govern your use of DevFolio (
        {APP_DOMAIN}). By accessing or using DevFolio, you agree to these Terms.
        If you do not agree, do not use the service.
      </p>

      <Section title="Description of service">
        <p>
          DevFolio is a portfolio platform for Roblox developers to showcase
          public game statistics, contributions, and profile customization. Game
          data displayed on DevFolio is sourced from Roblox&apos;s public APIs and
          is subject to Roblox&apos;s own terms and availability.
        </p>
      </Section>

      <Section title="Account requirements">
        <ul className="list-disc pl-5 space-y-1.5">
          <li>You must have a valid Roblox account to claim a DevFolio page.</li>
          <li>
            You must be the legitimate holder of the Roblox account you
            connect, verified via Roblox OAuth or our bio verification flow.
          </li>
          <li>
            You are responsible for activity that occurs under your DevFolio
            account.
          </li>
        </ul>
      </Section>

      <Section title="Acceptable use">
        <p>You agree not to:</p>
        <ul className="list-disc pl-5 mt-2 space-y-1.5">
          <li>Impersonate another person or Roblox account</li>
          <li>
            Misrepresent game ownership, development contributions, or
            verification status
          </li>
          <li>
            Attempt to manipulate stats, scrape the service abusively, or
            interfere with DevFolio&apos;s operation
          </li>
          <li>Use DevFolio for unlawful, harassing, or deceptive purposes</li>
        </ul>
      </Section>

      <Section title="Content ownership">
        <p>
          You retain ownership of original content you add to DevFolio (such as
          your bio, tagline, and theme choices). Game statistics, thumbnails, and
          related metadata are sourced from Roblox and remain subject to
          Roblox&apos;s terms. By using DevFolio, you grant us a limited license
          to display your public portfolio and associated customization on the
          service.
        </p>
      </Section>

      <Section title="Service availability">
        <p>
          DevFolio is provided on an &quot;as is&quot; and &quot;as
          available&quot; basis. We do not guarantee uninterrupted uptime,
          error-free operation, or permanent availability of any feature. We may
          modify, suspend, or discontinue parts of the service at any time.
        </p>
      </Section>

      <Section title="Account termination">
        <p>
          You may delete your account at any time from Dashboard → Settings. We
          may suspend or remove accounts that violate these Terms, misrepresent
          contributions, or pose a risk to other users or the platform.
        </p>
      </Section>

      <Section title="Limitation of liability">
        <p>
          To the fullest extent permitted by law, DevFolio and its operators will
          not be liable for indirect, incidental, special, consequential, or
          punitive damages, or for loss of profits, data, or goodwill arising
          from your use of the service. Our total liability for any claim related
          to DevFolio is limited to the amount you paid us in the twelve months
          before the claim (which is zero for the free service).
        </p>
      </Section>

      <Section title="Changes to these Terms">
        <p>
          We may update these Terms from time to time. Continued use of DevFolio
          after changes are posted constitutes acceptance of the revised Terms.
          The &quot;Last updated&quot; date above reflects the latest revision.
        </p>
      </Section>

      <Section title="Contact">
        <p>
          Questions about these Terms? Email{" "}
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
