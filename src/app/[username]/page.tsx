import { ClientRedirect } from "@/components/navigation/ClientRedirect";
import { profilePath } from "@/lib/profile-path";

interface PageProps {
  params: Promise<{ username: string }>;
}

/** Legacy top-level URLs like /zump4 → /users/zump4 */
export default async function LegacyProfileRedirect({ params }: PageProps) {
  const { username } = await params;
  return <ClientRedirect href={profilePath(username)} />;
}
