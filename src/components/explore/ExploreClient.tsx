"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Segmented } from "@/components/ui/Segmented";
import { Reveal } from "@/components/ui/Reveal";
import { inputClass, selectClass } from "@/components/ui/fields";
import { BadgeCheck, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { RobloxImage } from "@/components/ui/RobloxImage";
import type { FeaturedDeveloper } from "@/lib/featured-developers";
import { formatNumber } from "@/lib/utils";
import { profilePath } from "@/lib/profile-path";

interface ExploreProfile {
  slug: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  tagline: string | null;
  totalVisits: number;
  gameCount: number;
  topGameThumb: string | null;
  hasVerified: boolean;
  isRegistered?: boolean;
}

interface ExploreClientProps {
  featured: FeaturedDeveloper[];
}

export function ExploreClient({ featured }: ExploreClientProps) {
  const searchParams = useSearchParams();
  const [profiles, setProfiles] = useState<ExploreProfile[]>([]);
  const [pagination, setPagination] = useState({
    page: 1,
    total: 0,
    totalPages: 1,
    from: 0,
    to: 0,
  });
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState(searchParams.get("sort") ?? "visits");
  const [filter, setFilter] = useState(searchParams.get("filter") ?? "all");
  const [search, setSearch] = useState(searchParams.get("search") ?? "");
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    void (async () => {
      try {
        const params = new URLSearchParams({
          page: String(page),
          sort,
          filter,
          ...(debouncedSearch ? { search: debouncedSearch } : {}),
        });
        const res = await fetch(`/api/explore?${params}`);
        if (cancelled) return;
        if (res.ok) {
          const data = await res.json();
          setProfiles(data.profiles ?? []);
          setPagination(
            data.pagination ?? {
              page: 1,
              total: 0,
              totalPages: 1,
              from: 0,
              to: 0,
            }
          );
        } else {
          setError("Could not load profiles");
          setProfiles([]);
        }
      } catch {
        if (!cancelled) {
          setError("Could not load profiles");
          setProfiles([]);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [page, sort, filter, debouncedSearch]);

  const spot = (e: React.PointerEvent<HTMLAnchorElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
  };

  const goToPage = (nextPage: number) => {
    setPage(nextPage);
  };

  return (
    <div className="space-y-16">
      <section>
        <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
          <div>
            <h2 className="font-display font-semibold text-2xl tracking-[-0.03em] text-content-1">Famous creators</h2>
            <p className="text-sm text-content-2 mt-1">Well-known Roblox developers. Preview their portfolios before claiming your own.</p>
          </div>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {featured.map((f, i) => (
            <Reveal key={f.username} delay={Math.min(i, 7) * 0.04}>
              <Link
                prefetch={false}
                href={`/preview/${f.username}`}
                onPointerMove={spot}
                className="spot-card group block p-4 h-full"
              >
                <div className="flex items-center gap-3">
                  {f.avatarUrl ? (
                    <RobloxImage
                      src={f.avatarUrl}
                      alt={f.displayName}
                      width={40}
                      height={40}
                      fallbackLetter={f.letter}
                      fallbackColor={f.avatarBg}
                      className="w-10 h-10 rounded-full object-cover shrink-0 bg-surface-subtle"
                    />
                  ) : (
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center font-display font-bold text-xs text-white shrink-0"
                      style={{ backgroundColor: f.avatarBg }}
                    >
                      {f.letter}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="font-display font-semibold text-sm text-content-1 truncate">{f.displayName}</p>
                    <p className="text-[11.5px] text-content-3 truncate">{f.tagline}</p>
                  </div>
                </div>
                <div className="mt-4 flex items-baseline justify-between">
                  <span className="text-[11px] text-content-3">{f.visits === "Official" ? "Account" : "Visits"}</span>
                  <span className="font-mono text-[13px] font-semibold text-content-1">
                    {f.visits === "Official" ? "Official" : f.visits}
                  </span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      <section>
        <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
          <div>
            <h2 className="font-display font-semibold text-2xl tracking-[-0.03em] text-content-1">DevFolio creators</h2>
            <p className="text-sm text-content-2 mt-1">Everyone who has claimed a public page.</p>
          </div>
          <Segmented
            value={sort}
            onChange={(v) => {
              setSort(v);
              setPage(1);
            }}
            options={[
              { value: "visits", label: "Most visits" },
              { value: "games", label: "Most games" },
              { value: "joined", label: "New" },
              { value: "active", label: "Active" },
            ]}
          />
        </div>

        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-content-3 pointer-events-none" />
            <input
              type="search"
              placeholder="Search developers..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={cn(inputClass, "pl-11")}
            />
          </div>
          <select
            value={filter}
            onChange={(e) => {
              setFilter(e.target.value);
              setPage(1);
            }}
            className={cn(selectClass, "sm:w-52")}
          >
            <option value="all">All</option>
            <option value="verified">Verified only</option>
            <option value="group">Has group games</option>
            <option value="active">Active now</option>
          </select>
        </div>

        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-56 rounded-2xl skeleton" />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-line bg-surface-raised p-10 text-center">
            <p className="text-content-1 font-medium">{error}</p>
            <p className="text-sm text-content-2 mt-2">Try refreshing the page.</p>
          </div>
        ) : profiles.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line bg-surface-raised p-12 text-center">
            <p className="text-content-1 font-medium">No DevFolio creators yet</p>
            <p className="text-sm text-content-2 mt-2 max-w-md mx-auto">
              Registered public profiles appear here. Make sure your profile is set
              to Public in Settings, then{" "}
              <Link href="/claim" className="text-accent hover:underline">
                claim your page
              </Link>
              .
            </p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {profiles.map((p, i) => (
              <Reveal key={p.slug} delay={Math.min(i, 8) * 0.04}>
                <Link
                  href={profilePath(p.slug)}
                  onPointerMove={spot}
                  className="spot-card group block overflow-hidden h-full"
                >
                  <div className="relative h-28 bg-surface-subtle overflow-hidden rounded-t-[inherit]">
                    {p.topGameThumb && (
                      <RobloxImage
                        src={p.topGameThumb}
                        alt=""
                        fill
                        fallbackLetter={p.displayName[0] ?? "?"}
                        className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.06]"
                        sizes="400px"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-surface-raised via-transparent to-transparent" />
                  </div>
                  <div className="px-5 pb-5 -mt-7 relative">
                    {p.avatarUrl ? (
                      <RobloxImage
                        src={p.avatarUrl}
                        alt={p.displayName}
                        width={52}
                        height={52}
                        fallbackLetter={p.displayName[0] ?? "?"}
                        className="w-[52px] h-[52px] rounded-full object-cover ring-4 ring-surface-raised bg-surface-subtle"
                      />
                    ) : (
                      <div className="w-[52px] h-[52px] rounded-full ring-4 ring-surface-raised bg-surface-subtle flex items-center justify-center font-display font-bold text-content-2">
                        {(p.displayName[0] ?? "?").toUpperCase()}
                      </div>
                    )}
                    <div className="mt-3 flex items-center gap-1.5">
                      <p className="font-display font-semibold text-content-1 truncate">{p.displayName}</p>
                      {p.hasVerified && <BadgeCheck size={15} className="text-accent shrink-0" />}
                    </div>
                    <p className="text-xs text-content-3 truncate mt-0.5">{p.tagline || `@${p.username}`}</p>
                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <div className="rounded-xl bg-surface-subtle px-3 py-2">
                        <div className="font-mono text-[14px] font-semibold text-content-1">{formatNumber(p.totalVisits)}</div>
                        <div className="text-[11px] text-content-3">visits</div>
                      </div>
                      <div className="rounded-xl bg-surface-subtle px-3 py-2">
                        <div className="font-mono text-[14px] font-semibold text-content-1">{p.gameCount}</div>
                        <div className="text-[11px] text-content-3">games</div>
                      </div>
                    </div>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        )}

        {!loading && !error && pagination.totalPages > 1 && (
          <div className="flex items-center justify-between text-sm mt-6">
            <p className="text-content-3">
              Showing {pagination.from}–{pagination.to} of {pagination.total}
            </p>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="border border-line rounded-full"
                disabled={pagination.page <= 1}
                onClick={() => goToPage(pagination.page - 1)}
              >
                Previous
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="border border-line rounded-full"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => goToPage(pagination.page + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
