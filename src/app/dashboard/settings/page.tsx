import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { SettingsEditor } from "@/components/dashboard/SettingsEditor";

export default async function DashboardSettingsPage() {
  const session = await auth();
  const user = await prisma.user.findUnique({
    where: { id: session!.user.id },
  });

  if (!user) {
    return <p className="text-content-2">User not found.</p>;
  }

  return (
    <div className="space-y-6">
      <h1 className="font-display font-bold text-2xl text-content-1">
        Settings
      </h1>
      <SettingsEditor
        initialSlug={user.slug}
        initialIsPublic={user.isPublic}
      />
    </div>
  );
}
