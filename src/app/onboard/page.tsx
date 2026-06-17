import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { OnboardingWizard } from "@/components/onboard/OnboardingWizard";
import { Footer } from "@/components/landing/Footer";

export default async function OnboardPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    include: { _count: { select: { games: true } } },
  });
  if (!user) redirect("/login");

  return (
    <>
      <OnboardingWizard
        displayName={user.displayName}
        avatarUrl={user.avatarUrl}
        slug={user.slug}
        initialGameCount={user._count.games}
      />
      <Footer />
    </>
  );
}
