import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getProfileViewStats } from "@/lib/profile-db";
import { formatNumber, formatRelativeTime } from "@/lib/utils";
import Link from "next/link";
import { ClientRedirect } from "@/components/navigation/ClientRedirect";
import { Button } from "@/components/ui/Button";
import { getAppUrl } from "@/lib/app-url";
import { profilePath, profilePublicUrl } from "@/lib/profile-path";

export default async function DashboardOverviewPage() {
  const session = await auth();
  const user = await prisma.user.findUnique({
    where: { id: session!.user.id },
    include: {
      games: { where: { isVisible: true } },
    },
  });

  if (!user) {
    return <p className="text-content-2">User not found.</p>;
  }

  if (user.games.length === 0) {
    return <ClientRedirect href="/onboard" message="Setting up your portfolio..." />;
  }

  const viewStats = await getProfileViewStats(user.id);
  const totalVisits = user.games.reduce(
    (sum, g) => sum + Number(g.visits),
    0
  );
  const lastSynced = user.games.reduce(
    (latest, g) => (g.lastSynced > latest ? g.lastSynced : latest),
    user.createdAt
  );
  const appUrl = getAppUrl();
  const profileUrl = profilePublicUrl(user.slug, appUrl);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display font-bold text-2xl text-content-1">
          Welcome back, {user.displayName}
        </h1>
        <p className="text-sm text-content-2 mt-1">
          Manage your portfolio and keep your games in sync.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total visits", value: formatNumber(totalVisits) },
          { label: "Games", value: user.games.length.toString() },
          {
            label: "Profile views (7d)",
            value: formatNumber(viewStats.week),
          },
          {
            label: "Last synced",
            value: formatRelativeTime(lastSynced.toISOString()),
          },
        ].map((stat) => (
          <div key={stat.label} className="surface-card rounded-xl p-4">
            <p className="text-xs text-content-3">{stat.label}</p>
            <p className="font-mono font-semibold text-xl text-content-1 mt-1">
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      <div className="surface-card rounded-xl p-5">
        <p className="text-sm text-content-2 mb-1">All-time profile views</p>
        <p className="font-mono text-2xl text-content-1">
          {formatNumber(viewStats.all)}
        </p>
        <p className="text-xs text-content-3 mt-1">
          {formatNumber(viewStats.month)} in the last 30 days
        </p>
      </div>

      <div className="surface-card rounded-xl p-5">
        <p className="text-sm text-content-2 mb-2">Your profile is live at</p>
        <div className="flex flex-wrap items-center gap-3">
          <code className="text-sm font-mono text-accent">{profileUrl}</code>
          <Link href={profilePath(user.slug)}>
            <Button size="sm" variant="ghost" className="border border-line">
              View →
            </Button>
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link href="/dashboard/games">
          <Button>Manage games</Button>
        </Link>
        <Link href="/dashboard/customize">
          <Button variant="ghost" className="border border-line">
            Customize profile
          </Button>
        </Link>
        <Link href="/onboard">
          <Button variant="ghost" className="border border-line">
            Re-run setup
          </Button>
        </Link>
      </div>
    </div>
  );
}
