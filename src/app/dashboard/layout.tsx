import { redirect } from "next/navigation";
import { isUserBanned, loadSessionUser } from "@/lib/admin-auth";
import { DashboardNav } from "@/components/dashboard/DashboardNav";
import { Footer } from "@/components/landing/Footer";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const result = await loadSessionUser();
  if (!result) {
    console.warn("[dashboard/layout] no session or user — redirecting to login");
    redirect("/login");
  }

  if (isUserBanned(result.user)) {
    console.warn("[dashboard/layout] banned user blocked", {
      userId: result.user.id,
    });
    redirect("/banned");
  }

  return (
    <div className="min-h-screen bg-surface flex flex-col">
      <div className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 py-8 w-full">
        <div className="flex gap-10">
          <DashboardNav />
          <main className="flex-1 min-w-0">{children}</main>
        </div>
      </div>
      <Footer />
    </div>
  );
}
