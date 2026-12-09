import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getProfileViewStats } from "@/lib/profile-db";
import { formatNumber, formatRelativeTime } from "@/lib/utils";
import Link from "next/link";
import { ClientRedirect } from "@/components/navigation/ClientRedirect";
import { Button } from "@/components/ui/Button";
import { getAppUrl } from "@/lib/app-url";
import { profilePath, profilePublicUrl } from "@/lib/profile-path";
import { ArrowUpRight, Eye, Gamepad2, Palette, RefreshCw, Sparkles, TrendingUp } from "lucide-react";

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

  const stats = [
    { label: "Total visits", value: formatNumber(totalVisits), icon: Eye },
    { label: "Games", value: user.games.length.toString(), icon: Gamepad2 },
    { label: "Profile views · 7d", value: formatNumber(viewStats.week), icon: TrendingUp },
    { label: "Last synced", value: formatRelativeTime(lastSynced.toISOString()), icon: RefreshCw },
  ];

  return (
    <div className="space-y-6">
      <div className="df-rise">
        <p className="text-[11px] uppercase tracking-[0.2em] text-content-3 mb-2">Overview</p>
        <h1 className="font-display font-semibold text-[clamp(1.9rem,4vw,2.6rem)] tracking-[-0.04em] leading-tight text-content-1">
          Welcome back, <span className="text-gradient-accent">{user.displayName}</span>
        </h1>
        <p className="text-[15px] text-content-2 mt-2">Manage your portfolio and keep your games in sync.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {stats.map((stat, i) => (
          <div
            key={stat.label}
            className="surface-card surface-card-hover p-5 df-rise"
            style={{ ["--d" as string]: 80 + i * 60 }}
          >
            <stat.icon size={16} className="text-accent" />
            <p className="font-mono font-semibold text-2xl text-content-1 mt-4 tracking-tight">{stat.value}</p>
            <p className="text-xs text-content-3 mt-1">{stat.label}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-[1.4fr_1fr] gap-3">
        <div className="relative overflow-hidden surface-card p-6 df-rise" style={{ ["--d" as string]: 320 }}>
          <div
            className="absolute -right-24 -top-24 w-72 h-72 rounded-full pointer-events-none"
            style={{ background: "radial-gradient(closest-side, var(--glow), transparent)" }}
            aria-hidden
          />
          <p className="relative text-sm text-content-2">Your profile is live at</p>
          <code className="relative block mt-2 font-mono text-[15px] text-content-1 break-all">{profileUrl}</code>
          <div className="relative mt-5 flex flex-wrap gap-2">
            <Link href={profilePath(user.slug)}>
              <Button size="sm">View profile <ArrowUpRight size={14} /></Button>
            </Link>
            <Link href="/dashboard/customize">
              <Button size="sm" variant="ghost" className="border border-line hover:bg-surface-subtle">
                Customize
              </Button>
            </Link>
          </div>
        </div>

        <div className="surface-card p-6 df-rise" style={{ ["--d" as string]: 380 }}>
          <p className="text-sm text-content-2">All-time profile views</p>
          <p className="font-mono text-4xl font-semibold tracking-tight text-content-1 mt-2">{formatNumber(viewStats.all)}</p>
          <p className="text-xs text-content-3 mt-2">{formatNumber(viewStats.month)} in the last 30 days</p>
        </div>
      </div>

      <div className="grid sm:grid-cols-3 gap-3">
        {[
          { href: "/dashboard/games", title: "Manage games", body: "Pick, hide and reorder what's on your page.", icon: Gamepad2 },
          { href: "/dashboard/customize", title: "Customize profile", body: "Themes, layouts, card styles and fonts.", icon: Palette },
          { href: "/onboard", title: "Re-run setup", body: "Walk through onboarding again.", icon: Sparkles },
        ].map((a, i) => (
          <Link
            key={a.href}
            href={a.href}
            className="group surface-card surface-card-hover p-5 df-rise"
            style={{ ["--d" as string]: 440 + i * 60 }}
          >
            <span className="w-9 h-9 rounded-xl bg-accent-subtle text-accent flex items-center justify-center">
              <a.icon size={16} />
            </span>
            <div className="mt-4 flex items-center justify-between font-semibold text-content-1">
              {a.title}
              <ArrowUpRight size={16} className="text-content-3 transition-all duration-300 group-hover:text-accent group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </div>
            <p className="text-sm text-content-2 mt-1">{a.body}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
