import { permanentRedirect } from "next/navigation";
import { findPublicUser } from "@/lib/profile-db";
import { profilePath } from "@/lib/profile-path";
import { PreviewProfileClient } from "./PreviewProfileClient";

interface PageProps {
  params: Promise<{ username: string }>;
}

export default async function PreviewProfilePage({ params }: PageProps) {
  const { username } = await params;
  const user = await findPublicUser(username);

  if (user) {
    permanentRedirect(profilePath(user.slug));
  }

  return <PreviewProfileClient />;
}
