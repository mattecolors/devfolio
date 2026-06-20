import { redirect } from "next/navigation";
import { isAdminRole } from "@/lib/admin-auth";
import { Footer } from "@/components/landing/Footer";
import { requireProtectedSession } from "@/lib/require-protected-session";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = await requireProtectedSession("admin/layout");

  if (!isAdminRole(user.role)) {
    console.warn("[admin/layout] insufficient role", {
      userId: user.id,
      role: user.role,
    });
    redirect("/");
  }

  return (
    <div className="min-h-screen bg-surface flex flex-col">
      <div className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 py-8 w-full">
        {children}
      </div>
      <Footer />
    </div>
  );
}
