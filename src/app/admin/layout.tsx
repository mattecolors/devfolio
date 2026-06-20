import { redirect } from "next/navigation";
import { isAdminRole, isUserBanned, loadSessionUser } from "@/lib/admin-auth";
import { Footer } from "@/components/landing/Footer";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const result = await loadSessionUser();
  if (!result) {
    console.warn("[admin/layout] no session or user — redirecting to login");
    redirect("/login?callbackUrl=/admin");
  }

  if (isUserBanned(result.user)) {
    console.warn("[admin/layout] banned user blocked", { userId: result.user.id });
    redirect("/banned");
  }

  if (!isAdminRole(result.user.role)) {
    console.warn("[admin/layout] insufficient role", {
      userId: result.user.id,
      role: result.user.role,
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
