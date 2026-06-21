"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/Button";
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

  const goToPage = (nextPage: number) => {
    setPage(nextPage);
  };

  return (
    <div className="space-y-8">
      <section>
        <h2 className="text-xs text-content-3 uppercase tracking-wider mb-1">
          Famous creators
        </h2>
        <p className="text-sm text-content-2 mb-4">
          Well-known Roblox developers — preview their portfolios before claiming
          your own.
        </p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {featured.map((f) => (
            <Link
              key={f.username}
              href={`/preview/${f.username}`}
              className="surface-card surface-card-hover rounded-xl p-4 block"
            >
              <div className="flex items-center gap-3 mb-2">
                {f.avatarUrl ? (
                  <RobloxImage
                    src={f.avatarUrl}
                    alt={f.displayName}
                    width={36}
                    height={36}
                    fallbackLetter={f.letter}
                    fallbackColor={f.avatarBg}
                    className="w-9 h-9 rounded-full object-cover shrink-0"
                  />
                ) : (
                  <div
                    className="w-9 h-9 rounded-full flex items-center justify-center font-display font-bold text-xs text-white shrink-0"
                    style={{ backgroundColor: f.avatarBg }}
                  >
                    {f.letter}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="font-display font-semibold text-sm text-content-1 truncate">
                    {f.displayName}
                  </p>
                  <p className="text-[11px] text-content-3 truncate">
                    {f.tagline}
                  </p>
                </div>
              </div>
              <p className="text-[11px] text-content-3">
                {f.visits === "Official"
                  ? "Official account"
                  : `${f.visits} visits`}
              </p>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-xs text-content-3 uppercase tracking-wider mb-4">
          DevFolio creators
        </h2>

        <div className="flex flex-wrap gap-3 items-center mb-4">
          <input
            type="search"
            placeholder="Search developers..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 min-w-[200px] h-10 px-3 rounded-lg bg-surface-raised border border-line text-sm"
          />
          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            className="h-10 px-3 rounded-lg bg-surface-raised border border-line text-sm"
          >
            <option value="visits">Most visits</option>
            <option value="games">Most games</option>
            <option value="joined">Recently joined</option>
            <option value="active">Recently active</option>
          </select>
          <select
            value={filter}
            onChange={(e) => {
              setFilter(e.target.value);
              setPage(1);
            }}
            className="h-10 px-3 rounded-lg bg-surface-raised border border-line text-sm"
          >
            <option value="all">All</option>
            <option value="verified">Verified only</option>
            <option value="group">Has group games</option>
            <option value="active">Active now</option>
          </select>
        </div>

        {loading ? (
          <p className="text-content-3 text-sm">Loading...</p>
        ) : error ? (
          <div className="surface-card rounded-xl p-8 text-center">
            <p className="text-content-1 font-medium">{error}</p>
            <p className="text-sm text-content-2 mt-2">Try refreshing the page.</p>
          </div>
        ) : profiles.length === 0 ? (
          <div className="surface-card rounded-xl p-12 text-center">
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
            {profiles.map((p) => (
              <Link
                key={p.slug}
                href={profilePath(p.slug)}
                className="surface-card surface-card-hover rounded-xl p-5 block"
              >
                <div className="flex items-center gap-3 mb-3">
                  {p.avatarUrl ? (
                    <RobloxImage
                      src={p.avatarUrl}
                      alt={p.displayName}
                      width={40}
                      height={40}
                      fallbackLetter={p.displayName[0] ?? "?"}
                      className="w-10 h-10 rounded-full object-cover shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-surface-subtle flex items-center justify-center font-display font-bold text-sm text-content-2">
                      {(p.displayName[0] ?? "?").toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="font-display font-semibold text-content-1 truncate">
                      {p.displayName}
                    </p>
                    {p.tagline ? (
                      <p className="text-xs text-content-3 truncate">
                        {p.tagline}
                      </p>
                    ) : (
                      <p className="text-xs text-content-3 truncate">
                        @{p.username}
                      </p>
                    )}
                  </div>
                </div>
                {p.topGameThumb && (
                  <div className="relative w-full h-20 rounded-lg overflow-hidden mb-3 bg-surface-subtle">
                    <RobloxImage
                      src={p.topGameThumb}
                      alt=""
                      fill
                      fallbackLetter={p.displayName[0] ?? "?"}
                      className="object-cover"
                      sizes="200px"
                    />
                  </div>
                )}
                <div className="flex items-center justify-between text-xs font-mono text-content-2">
                  <span>{formatNumber(p.totalVisits)} visits</span>
                  <span>{p.gameCount} games</span>
                </div>
                <div className="flex items-center gap-2 mt-2">
                  <span className="text-[10px] text-accent">On DevFolio</span>
                  {p.hasVerified && (
                    <span className="text-[10px] text-verified">Verified ✓</span>
                  )}
                </div>
              </Link>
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
                className="border border-line"
                disabled={pagination.page <= 1}
                onClick={() => goToPage(pagination.page - 1)}
              >
                Previous
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="border border-line"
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
