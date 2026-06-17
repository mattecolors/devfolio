import { permanentRedirect } from "next/navigation";
import { findPublicUser } from "@/lib/profile-db";
import { profilePath } from "@/lib/profile-path";

interface PageProps {
  params: Promise<{ username: string }>;
}

export default async function LegacyProfileRedirect({ params }: PageProps) {
  const { username } = await params;
  const user = await findPublicUser(username);

  if (user) {
    permanentRedirect(profilePath(user.slug));
  }

  permanentRedirect(`/preview/${encodeURIComponent(username)}`);
}
