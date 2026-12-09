import { DashboardNav } from "@/components/dashboard/DashboardNav";
import { Footer } from "@/components/landing/Footer";
import { requireProtectedSession } from "@/lib/require-protected-session";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireProtectedSession("dashboard/layout");

  return (
    <div className="relative min-h-screen bg-surface flex flex-col -mt-14 pt-14">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[420px] overflow-hidden" aria-hidden>
        <div className="absolute inset-0 blueprint" />
        <div
          className="absolute left-1/2 -top-56 w-[1000px] h-[600px] -translate-x-1/2 rounded-full"
          style={{ background: "radial-gradient(closest-side, var(--glow), transparent)" }}
        />
      </div>
      <div className="relative flex-1 max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-28 lg:pb-16 w-full">
        <div className="flex gap-10">
          <DashboardNav />
          <main className="flex-1 min-w-0">{children}</main>
        </div>
      </div>
      <Footer />
    </div>
  );
}
