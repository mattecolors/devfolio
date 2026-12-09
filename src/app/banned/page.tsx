import Link from "next/link";
import { redirect } from "next/navigation";
import { auth, signOut } from "@/auth";
import { prisma } from "@/lib/prisma";
import { isUserBanned } from "@/lib/admin-auth";
import { Footer } from "@/components/landing/Footer";
import { Button } from "@/components/ui/Button";

export const dynamic = "force-dynamic";

export default async function BannedPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      banReason: true,
      bannedUntil: true,
      banPermanent: true,
    },
  });

  if (!user || !isUserBanned(user)) {
    redirect("/dashboard");
  }

  const expiryText = user.banPermanent
    ? "Permanent"
    : user.bannedUntil
      ? user.bannedUntil.toLocaleString()
      : "Unknown";

  return (
    <div className="min-h-screen bg-surface flex flex-col">
      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="max-w-md w-full space-y-6 text-center df-rise">
          <h1 className="font-display font-semibold text-[clamp(1.75rem,3.6vw,2.4rem)] tracking-[-0.04em] leading-tight text-content-1">
            Account suspended
          </h1>
          <p className="text-sm text-content-2">
            Your DevFolio account has been suspended and you cannot access the
            dashboard.
          </p>
          {user.banReason && (
            <div className="surface-card p-4 border border-line text-left">
              <p className="text-xs text-content-3 mb-1">Reason</p>
              <p className="text-sm text-content-1">{user.banReason}</p>
              <p className="text-xs text-content-3 mt-3">
                {user.banPermanent ? "Duration: Permanent" : `Expires: ${expiryText}`}
              </p>
            </div>
          )}
          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/" });
            }}
          >
            <Button type="submit" variant="ghost" className="border border-line">
              Sign out
            </Button>
          </form>
          <Link href="/" className="text-sm text-content-3 hover:text-content-1 block">
            Return to homepage
          </Link>
        </div>
      </div>
      <Footer />
    </div>
  );
}
