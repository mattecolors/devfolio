import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { CustomizeEditor } from "@/components/dashboard/CustomizeEditor";
import { DEFAULT_THEME, type ProfileTheme } from "@/types";

export default async function DashboardCustomizePage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
  });
  if (!user) redirect("/login");

  const theme = {
    ...DEFAULT_THEME,
    ...((user.theme as Partial<ProfileTheme>) ?? {}),
  };

  return (
    <CustomizeEditor
      initialTheme={theme}
      initialBio={user.bio ?? ""}
      initialTagline={user.tagline ?? ""}
      slug={user.slug}
      avatarUrl={user.avatarUrl}
      displayName={user.displayName}
    />
  );
}
