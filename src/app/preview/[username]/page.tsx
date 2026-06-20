import { redirect } from "next/navigation";
import { findRegisteredUser } from "@/lib/profile-db";
import { profilePath } from "@/lib/profile-path";
import { PreviewProfileClient } from "./PreviewProfileClient";

export default async function PreviewProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const user = await findRegisteredUser(username);

  if (user) {
    redirect(profilePath(user.slug));
  }

  return <PreviewProfileClient />;
}
