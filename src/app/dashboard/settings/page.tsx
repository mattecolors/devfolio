import { Suspense } from "react";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { SettingsEditor } from "@/components/dashboard/SettingsEditor";
import { SocialConnectionsEditor } from "@/components/dashboard/SocialConnectionsEditor";
import {
  isOAuthConfigured,
  normalizeSocialLinks,
  SOCIAL_PLATFORMS,
} from "@/lib/social-links";

function SocialSectionFallback() {
  return (
    <div className="surface-card p-5 h-32 animate-pulse bg-surface-subtle" />
  );
}

export default async function DashboardSettingsPage() {
  const session = await auth();
  const user = await prisma.user.findUnique({
    where: { id: session!.user.id },
  });

  if (!user) {
    return <p className="text-content-2">User not found.</p>;
  }

  const oauthAvailable = Object.fromEntries(
    SOCIAL_PLATFORMS.map((p) => [p.id, isOAuthConfigured(p)])
  );

  return (
    <div className="space-y-6">
      <h1 className="font-display font-semibold text-[clamp(1.75rem,3.6vw,2.4rem)] tracking-[-0.04em] leading-tight text-content-1">
        Settings
      </h1>

      <Suspense fallback={<SocialSectionFallback />}>
        <SocialConnectionsEditor
          initialLinks={normalizeSocialLinks(
            user.socialLinks as Record<string, unknown>
          )}
          oauthAvailable={oauthAvailable}
        />
      </Suspense>

      <SettingsEditor
        initialSlug={user.slug}
        initialIsPublic={user.isPublic}
        displayName={user.displayName}
      />
    </div>
  );
}
