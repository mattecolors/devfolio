import { redirect } from "next/navigation";
import { profilePath } from "@/lib/profile-path";

interface PageProps {
  params: Promise<{ username: string }>;
}

/** Legacy top-level URLs like /zump4 → /users/zump4 (client handles the rest). */
export default async function LegacyProfileRedirect({ params }: PageProps) {
  const { username } = await params;
  redirect(profilePath(username));
}
