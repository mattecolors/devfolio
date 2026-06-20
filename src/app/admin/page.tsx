import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { isAdminRole } from "@/lib/admin-auth";
import { AdminPanel } from "@/components/admin/AdminPanel";
import { Footer } from "@/components/landing/Footer";

export default async function AdminPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/");
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { role: true },
  });

  if (!user || !isAdminRole(user.role)) {
    redirect("/");
  }

  return (
    <div className="min-h-screen bg-surface flex flex-col">
      <div className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 py-8 w-full">
        <AdminPanel actorRole={user.role} />
      </div>
      <Footer />
    </div>
  );
}
