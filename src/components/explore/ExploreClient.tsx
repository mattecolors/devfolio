"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { formatNumber } from "@/lib/utils";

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
}

const FEATURED = [
  { slug: "Defaultio", label: "Defaultio" },
  { slug: "asimo3089", label: "asimo3089" },
  { slug: "Cleanse", label: "Cleanse" },
];

export function ExploreClient() {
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

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
      setLoading(true);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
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
        setProfiles(data.profiles);
        setPagination(data.pagination);
      }
      setLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [page, sort, filter, debouncedSearch]);

  const goToPage = (nextPage: number) => {
    setPage(nextPage);
    setLoading(true);
  };

  return (
    <div className="space-y-8">
      <section>
        <h2 className="text-xs text-content-3 uppercase tracking-wider mb-4">
          Featured
        </h2>
        <div className="grid sm:grid-cols-3 gap-4">
          {FEATURED.map((f) => (
            <Link
              key={f.slug}
              href={`/preview/${f.slug}`}
              className="surface-card rounded-xl p-5 hover:-translate-y-1 transition-transform"
            >
              <p className="font-display font-semibold text-content-1">
                {f.label}
              </p>
              <p className="text-xs text-content-3 mt-1">View portfolio →</p>
            </Link>
          ))}
        </div>
      </section>

      <div className="flex flex-wrap gap-3 items-center">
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
            setLoading(true);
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
            setLoading(true);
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
      ) : profiles.length === 0 ? (
        <div className="surface-card rounded-xl p-12 text-center">
          <p className="text-content-2">No developers found</p>
          <p className="text-sm text-content-3 mt-2">
            Try a different search or{" "}
            <Link href="/login" className="text-accent hover:underline">
              claim your profile
            </Link>
          </p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {profiles.map((p) => (
            <Link
              key={p.slug}
              href={`/${p.slug}`}
              className="surface-card surface-card-hover rounded-xl p-5 block transition-transform hover:-translate-y-1"
            >
              <div className="flex items-center gap-3 mb-3">
                {p.avatarUrl ? (
                  <Image
                    src={p.avatarUrl}
                    alt=""
                    width={40}
                    height={40}
                    className="rounded-full"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-surface-subtle" />
                )}
                <div className="min-w-0">
                  <p className="font-display font-semibold text-content-1 truncate">
                    {p.displayName}
                  </p>
                  {p.tagline && (
                    <p className="text-xs text-content-3 truncate">
                      {p.tagline}
                    </p>
                  )}
                </div>
              </div>
              {p.topGameThumb && (
                <div className="relative w-full h-20 rounded-lg overflow-hidden mb-3 bg-surface-subtle">
                  <Image
                    src={p.topGameThumb}
                    alt=""
                    fill
                    className="object-cover"
                    sizes="200px"
                  />
                </div>
              )}
              <div className="flex items-center justify-between text-xs font-mono text-content-2">
                <span>{formatNumber(p.totalVisits)} visits</span>
                <span>{p.gameCount} games</span>
              </div>
              {p.hasVerified && (
                <span className="text-[10px] text-accent mt-2 inline-block">
                  Verified ✓
                </span>
              )}
            </Link>
          ))}
        </div>
      )}

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between text-sm">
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
    </div>
  );
}
