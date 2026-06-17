import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { DashboardNav } from "@/components/dashboard/DashboardNav";
import { Footer } from "@/components/landing/Footer";
import { signOut } from "@/auth";
import Link from "next/link";

async function SignOutButton() {
  return (
    <form
      action={async () => {
        "use server";
        await signOut({ redirectTo: "/" });
      }}
    >
      <button
        type="submit"
        className="text-sm text-content-3 hover:text-content-1 transition-colors"
      >
        Sign out
      </button>
    </form>
  );
}

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  return (
    <div className="min-h-screen bg-surface pb-20 lg:pb-0">
      <header className="border-b border-line bg-surface-raised/80 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <Link
            href="/dashboard"
            className="font-display font-bold text-content-1 text-[15px]"
          >
            DevFolio
          </Link>
          <div className="flex items-center gap-4">
            <Link
              href={`/${session.user.slug ?? session.user.robloxUsername}`}
              className="text-sm text-content-2 hover:text-content-1 hidden sm:inline"
            >
              View profile
            </Link>
            <SignOutButton />
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex gap-10">
          <DashboardNav />
          <main className="flex-1 min-w-0">{children}</main>
        </div>
      </div>
      <Footer />
    </div>
  );
}
