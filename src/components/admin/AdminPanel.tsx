"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { profilePath } from "@/lib/profile-path";
import { formatNumber } from "@/lib/utils";
import { adminFetch } from "@/lib/admin-fetch";

type Tab =
  | "overview"
  | "users"
  | "banned"
  | "blacklist"
  | "force-sync"
  | "ip-bans";

interface AdminUserRow {
  id: string;
  robloxUsername: string;
  slug: string;
  role: string;
  createdAt: string;
  lastSyncedAt: string | null;
  banned: boolean;
  banReason: string | null;
  bannedUntil: string | null;
  banPermanent: boolean;
  bannedByUsername?: string | null;
}

interface BlacklistEntry {
  id: string;
  groupId: string;
  groupName: string;
  mode: string;
  blockedRoleIds: number[];
  reason: string | null;
}

const TABS: { id: Tab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "users", label: "Users" },
  { id: "banned", label: "Banned" },
  { id: "blacklist", label: "Group Blacklist" },
  { id: "force-sync", label: "Force Sync" },
  { id: "ip-bans", label: "IP Bans" },
];

export function AdminPanel({ actorRole }: { actorRole: string }) {
  const [tab, setTab] = useState<Tab>("overview");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [overview, setOverview] = useState<{
    stats: Record<string, number>;
    recentSignups: AdminUserRow[];
    flaggedAttempts: { id: string; field: string; content: string; username: string; createdAt: string }[];
    forceSyncRuns: { id: string; usersTotal: number; usersProcessed: number; status: string; startedAt: string }[];
  } | null>(null);

  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [userPage, setUserPage] = useState(1);
  const [userPages, setUserPages] = useState(1);
  const [userQuery, setUserQuery] = useState("");
  const [userFilter, setUserFilter] = useState("all");
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [selectedUser, setSelectedUser] = useState<{
    user: AdminUserRow & { bio: string | null; lastKnownIp: string | null };
    games: { id: string; title: string; visits: number; isGroupGame: boolean; isVisible: boolean }[];
  } | null>(null);

  const [bannedUsers, setBannedUsers] = useState<AdminUserRow[]>([]);
  const [blacklists, setBlacklists] = useState<BlacklistEntry[]>([]);

  const [groupInput, setGroupInput] = useState("");
  const [fetchedRoles, setFetchedRoles] = useState<{ id: number; name: string; rank: number }[]>([]);
  const [fetchedGroupName, setFetchedGroupName] = useState("");
  const [fetchedGroupId, setFetchedGroupId] = useState("");
  const [blacklistMode, setBlacklistMode] = useState<"full_group" | "specific_roles">("full_group");
  const [selectedRoleIds, setSelectedRoleIds] = useState<number[]>([]);
  const [blacklistReason, setBlacklistReason] = useState("");

  const [banReason, setBanReason] = useState("");
  const [banDuration, setBanDuration] = useState<"1d" | "7d" | "30d" | "permanent">("7d");

  const [forceProgress, setForceProgress] = useState<{
    usersTotal: number;
    usersProcessed: number;
    status: string;
  } | null>(null);

  const [ipInput, setIpInput] = useState("");
  const [ipReason, setIpReason] = useState("");
  const [ipBans, setIpBans] = useState<
    { ip: string; reason: string; active: boolean; bannedUntil: string | null; banPermanent: boolean }[]
  >([]);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminFetch<{
        stats: Record<string, number>;
        recentSignups: AdminUserRow[];
        flaggedAttempts: {
          id: string;
          field: string;
          content: string;
          username: string;
          createdAt: string;
        }[];
        forceSyncRuns: {
          id: string;
          usersTotal: number;
          usersProcessed: number;
          status: string;
          startedAt: string;
        }[];
      }>("/api/admin/overview");
      setOverview(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(userPage),
        filter: userFilter,
        ...(userQuery ? { q: userQuery } : {}),
      });
      const data = await adminFetch<{
        users: AdminUserRow[];
        pagination: { pages: number };
      }>(`/api/admin/users?${params}`);
      setUsers(data.users);
      setUserPages(data.pagination.pages);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setLoading(false);
    }
  }, [userPage, userFilter, userQuery]);

  const loadUserDetail = async (id: string) => {
    setSelectedUserId(id);
    try {
      const data = await adminFetch<NonNullable<typeof selectedUser>>(
        `/api/admin/users/${id}`
      );
      setSelectedUser(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load user");
    }
  };

  const loadBanned = useCallback(async () => {
    try {
      const data = await adminFetch<{ users: AdminUserRow[] }>("/api/admin/banned");
      setBannedUsers(data.users);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load banned users");
    }
  }, []);

  const loadBlacklists = useCallback(async () => {
    try {
      const data = await adminFetch<{ entries: BlacklistEntry[] }>(
        "/api/admin/blacklist"
      );
      setBlacklists(data.entries);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load blacklists");
    }
  }, []);

  const loadForceSync = useCallback(async () => {
    try {
      const data = await adminFetch<{
        progress: typeof forceProgress;
      }>("/api/admin/force-sync");
      setForceProgress(data.progress);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load force sync");
    }
  }, []);

  const loadIpBans = useCallback(async () => {
    try {
      const data = await adminFetch<{
        bans: typeof ipBans;
      }>("/api/admin/ip-bans");
      setIpBans(data.bans);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load IP bans");
    }
  }, []);

  useEffect(() => {
    if (tab === "overview") void loadOverview();
    if (tab === "users") void loadUsers();
    if (tab === "banned") void loadBanned();
    if (tab === "blacklist") void loadBlacklists();
    if (tab === "force-sync") void loadForceSync();
    if (tab === "ip-bans") void loadIpBans();
  }, [tab, loadOverview, loadUsers, loadBanned, loadBlacklists, loadForceSync, loadIpBans]);

  useEffect(() => {
    if (tab !== "force-sync" || forceProgress?.status !== "running") return;
    const t = setInterval(() => void loadForceSync(), 3000);
    return () => clearInterval(t);
  }, [tab, forceProgress?.status, loadForceSync]);

  const adminAction = async (url: string, body?: object) => {
    setError(null);
    try {
      await adminFetch(url, {
        method: "POST",
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Action failed");
      return false;
    }
  };

  const fetchGroupRoles = async () => {
    setError(null);
    try {
      const data = await adminFetch<{
        groupId: string;
        groupName: string;
        roles: { id: number; name: string; rank: number }[];
      }>("/api/admin/blacklist/fetch-roles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ groupInput }),
      });
      setFetchedGroupId(data.groupId);
      setFetchedGroupName(data.groupName);
      setFetchedRoles(data.roles);
      setSelectedRoleIds([]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Fetch failed");
    }
  };

  const saveBlacklist = async () => {
    const ok = await adminAction("/api/admin/blacklist", {
      groupId: fetchedGroupId,
      groupName: fetchedGroupName,
      mode: blacklistMode,
      blockedRoleIds: blacklistMode === "specific_roles" ? selectedRoleIds : [],
      reason: blacklistReason,
    });
    if (ok) {
      setGroupInput("");
      setFetchedRoles([]);
      void loadBlacklists();
    }
  };

  const isOwner = actorRole === "owner";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display font-bold text-2xl text-content-1">Admin</h1>
        <p className="text-sm text-content-2 mt-1">
          Signed in as {actorRole}.{" "}
          <Link href="/dashboard" className="text-accent hover:underline">
            Back to dashboard
          </Link>
        </p>
      </div>

      <div className="flex gap-2 flex-wrap">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              tab === t.id
                ? "border-accent bg-accent-subtle text-content-1"
                : "border-line text-content-2 hover:text-content-1"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && (
        <p className="text-sm text-red-500 bg-red-500/10 px-3 py-2 rounded-lg">{error}</p>
      )}
      {loading && <p className="text-sm text-content-3">Loading...</p>}

      {tab === "overview" && overview && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {[
              ["Users", overview.stats.totalUsers],
              ["Games", overview.stats.totalGames],
              ["Profile views", overview.stats.totalViews],
              ["Syncs today", overview.stats.syncsToday],
              ["Banned", overview.stats.bannedCount],
            ].map(([label, value]) => (
              <div key={String(label)} className="surface-card rounded-xl p-4 border border-line">
                <p className="text-xs text-content-3">{label}</p>
                <p className="text-xl font-bold text-content-1 mt-1">
                  {formatNumber(Number(value))}
                </p>
              </div>
            ))}
          </div>

          <section>
            <h2 className="text-sm font-medium text-content-1 mb-3">Recent signups</h2>
            <div className="surface-card rounded-xl border border-line overflow-hidden">
              <table className="w-full text-sm">
                <thead className="text-xs text-content-3 border-b border-line">
                  <tr>
                    <th className="text-left p-3">User</th>
                    <th className="text-left p-3">Role</th>
                    <th className="text-left p-3">Joined</th>
                  </tr>
                </thead>
                <tbody>
                  {overview.recentSignups.map((u) => (
                    <tr key={u.id} className="border-b border-line/50 last:border-0">
                      <td className="p-3">
                        <Link href={profilePath(u.slug)} className="text-accent hover:underline">
                          @{u.slug}
                        </Link>
                      </td>
                      <td className="p-3 text-content-2">{u.role}</td>
                      <td className="p-3 text-content-3">
                        {new Date(u.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section>
            <h2 className="text-sm font-medium text-content-1 mb-3">Flagged content attempts</h2>
            <div className="space-y-2">
              {overview.flaggedAttempts.length === 0 ? (
                <p className="text-sm text-content-3">None yet</p>
              ) : (
                overview.flaggedAttempts.map((f) => (
                  <div key={f.id} className="surface-card rounded-lg p-3 border border-line text-sm">
                    <span className="text-content-1">@{f.username}</span>
                    <span className="text-content-3"> · {f.field} · </span>
                    <span className="text-content-2">{f.content}</span>
                    <span className="text-content-3 text-xs block mt-1">
                      {new Date(f.createdAt).toLocaleString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      )}

      {tab === "users" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <input
              type="search"
              value={userQuery}
              onChange={(e) => setUserQuery(e.target.value)}
              placeholder="Search username or slug"
              className="h-9 px-3 rounded-lg bg-surface-subtle border border-line text-sm flex-1 min-w-[200px]"
            />
            <select
              value={userFilter}
              onChange={(e) => {
                setUserFilter(e.target.value);
                setUserPage(1);
              }}
              className="h-9 px-3 rounded-lg bg-surface-subtle border border-line text-sm"
            >
              <option value="all">All</option>
              <option value="banned">Banned</option>
              <option value="moderators">Moderators</option>
            </select>
            <Button type="button" onClick={() => void loadUsers()}>
              Search
            </Button>
          </div>

          <div className="grid lg:grid-cols-2 gap-4">
            <div className="surface-card rounded-xl border border-line overflow-hidden">
              <table className="w-full text-sm">
                <thead className="text-xs text-content-3 border-b border-line">
                  <tr>
                    <th className="text-left p-3">User</th>
                    <th className="text-left p-3">Role</th>
                    <th className="text-left p-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr
                      key={u.id}
                      className={`border-b border-line/50 cursor-pointer hover:bg-surface-subtle ${
                        selectedUserId === u.id ? "bg-accent-subtle/40" : ""
                      }`}
                      onClick={() => void loadUserDetail(u.id)}
                    >
                      <td className="p-3">@{u.slug}</td>
                      <td className="p-3 text-content-2">{u.role}</td>
                      <td className="p-3 text-content-3">
                        {u.banned ? "Banned" : "Active"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="flex justify-between p-3 border-t border-line text-xs">
                <button
                  type="button"
                  disabled={userPage <= 1}
                  onClick={() => setUserPage((p) => p - 1)}
                  className="text-accent disabled:opacity-40"
                >
                  Prev
                </button>
                <span className="text-content-3">
                  Page {userPage} / {userPages}
                </span>
                <button
                  type="button"
                  disabled={userPage >= userPages}
                  onClick={() => setUserPage((p) => p + 1)}
                  className="text-accent disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>

            {selectedUser && (
              <div className="surface-card rounded-xl border border-line p-4 space-y-4">
                <div>
                  <h3 className="font-medium text-content-1">
                    @{selectedUser.user.slug}
                  </h3>
                  <p className="text-xs text-content-3 mt-1">
                    {selectedUser.user.robloxUsername} · {selectedUser.user.role}
                    {selectedUser.user.lastKnownIp && (
                      <> · IP {selectedUser.user.lastKnownIp}</>
                    )}
                  </p>
                  {selectedUser.user.bio && (
                    <p className="text-sm text-content-2 mt-2">{selectedUser.user.bio}</p>
                  )}
                </div>

                {!selectedUser.user.banned ? (
                  <div className="space-y-2">
                    <input
                      value={banReason}
                      onChange={(e) => setBanReason(e.target.value)}
                      placeholder="Ban reason (required)"
                      className="w-full h-9 px-3 rounded-lg border border-line bg-surface-subtle text-sm"
                    />
                    <select
                      value={banDuration}
                      onChange={(e) =>
                        setBanDuration(e.target.value as typeof banDuration)
                      }
                      className="w-full h-9 px-3 rounded-lg border border-line bg-surface-subtle text-sm"
                    >
                      <option value="1d">1 day</option>
                      <option value="7d">7 days</option>
                      <option value="30d">30 days</option>
                      <option value="permanent">Permanent</option>
                    </select>
                    <Button
                      type="button"
                      variant="ghost"
                      className="border border-red-500/40 text-red-400 w-full"
                      onClick={async () => {
                        const ok = await adminAction(
                          `/api/admin/users/${selectedUser.user.id}/ban`,
                          { reason: banReason, duration: banDuration }
                        );
                        if (ok) void loadUserDetail(selectedUser.user.id);
                      }}
                    >
                      Ban user
                    </Button>
                  </div>
                ) : (
                  <Button
                    type="button"
                    onClick={async () => {
                      const ok = await adminAction(
                        `/api/admin/users/${selectedUser.user.id}/unban`
                      );
                      if (ok) void loadUserDetail(selectedUser.user.id);
                    }}
                  >
                    Unban
                  </Button>
                )}

                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    className="border border-line text-xs"
                    onClick={async () => {
                      await adminAction(
                        `/api/admin/users/${selectedUser.user.id}/reset-bio`
                      );
                      void loadUserDetail(selectedUser.user.id);
                    }}
                  >
                    Reset bio
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    className="border border-line text-xs"
                    onClick={async () => {
                      await adminAction(`/api/admin/users/${selectedUser.user.id}/sync`);
                    }}
                  >
                    Force re-sync
                  </Button>
                  {isOwner && selectedUser.user.role !== "owner" && (
                    <>
                      {selectedUser.user.role !== "moderator" ? (
                        <Button
                          type="button"
                          variant="ghost"
                          className="border border-line text-xs"
                          onClick={async () => {
                            const ok = await adminAction(
                              `/api/admin/users/${selectedUser.user.id}/role`,
                              { role: "moderator" }
                            );
                            if (ok) void loadUserDetail(selectedUser.user.id);
                          }}
                        >
                          Promote to moderator
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          variant="ghost"
                          className="border border-line text-xs"
                          onClick={async () => {
                            const ok = await adminAction(
                              `/api/admin/users/${selectedUser.user.id}/role`,
                              { role: "user" }
                            );
                            if (ok) void loadUserDetail(selectedUser.user.id);
                          }}
                        >
                          Demote to user
                        </Button>
                      )}
                    </>
                  )}
                </div>

                <div>
                  <h4 className="text-xs text-content-3 uppercase mb-2">
                    Games ({selectedUser.games.length})
                  </h4>
                  <div className="max-h-48 overflow-y-auto space-y-1 text-xs">
                    {selectedUser.games.map((g) => (
                      <div key={g.id} className="flex justify-between text-content-2">
                        <span className="truncate">{g.title}</span>
                        <span className="text-content-3 shrink-0 ml-2">
                          {g.isVisible ? "visible" : "hidden"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "banned" && (
        <div className="surface-card rounded-xl border border-line overflow-hidden">
          <table className="w-full text-sm">
            <thead className="text-xs text-content-3 border-b border-line">
              <tr>
                <th className="text-left p-3">User</th>
                <th className="text-left p-3">Reason</th>
                <th className="text-left p-3">Expires</th>
                <th className="text-left p-3">Banned by</th>
                <th className="p-3" />
              </tr>
            </thead>
            <tbody>
              {bannedUsers.map((u) => (
                <tr key={u.id} className="border-b border-line/50">
                  <td className="p-3">@{u.slug}</td>
                  <td className="p-3 text-content-2 max-w-[200px] truncate">{u.banReason}</td>
                  <td className="p-3 text-content-3">
                    {u.banPermanent ? "Permanent" : u.bannedUntil ? new Date(u.bannedUntil).toLocaleDateString() : "—"}
                  </td>
                  <td className="p-3 text-content-3">{u.bannedByUsername ?? "—"}</td>
                  <td className="p-3">
                    <button
                      type="button"
                      className="text-xs text-accent hover:underline"
                      onClick={async () => {
                        await adminAction(`/api/admin/users/${u.id}/unban`);
                        void loadBanned();
                      }}
                    >
                      Unban
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "blacklist" && (
        <div className="space-y-6">
          <div className="surface-card rounded-xl border border-line p-4 space-y-3">
            <h2 className="text-sm font-medium text-content-1">Add blacklist</h2>
            <input
              value={groupInput}
              onChange={(e) => setGroupInput(e.target.value)}
              placeholder="Roblox group URL or ID"
              className="w-full h-9 px-3 rounded-lg border border-line bg-surface-subtle text-sm"
            />
            <Button type="button" onClick={() => void fetchGroupRoles()}>
              Fetch roles
            </Button>

            {fetchedRoles.length > 0 && (
              <div className="space-y-3 pt-2">
                <p className="text-sm text-content-2">
                  {fetchedGroupName} ({fetchedGroupId})
                </p>
                <div className="flex gap-4 text-sm">
                  <label className="flex items-center gap-2">
                    <input
                      type="radio"
                      checked={blacklistMode === "full_group"}
                      onChange={() => setBlacklistMode("full_group")}
                    />
                    Blacklist entire group
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="radio"
                      checked={blacklistMode === "specific_roles"}
                      onChange={() => setBlacklistMode("specific_roles")}
                    />
                    Blacklist specific roles
                  </label>
                </div>
                {blacklistMode === "specific_roles" && (
                  <div className="max-h-40 overflow-y-auto space-y-1 border border-line rounded-lg p-2">
                    {fetchedRoles.map((r) => (
                      <label key={r.id} className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={selectedRoleIds.includes(r.id)}
                          onChange={(e) => {
                            setSelectedRoleIds((prev) =>
                              e.target.checked
                                ? [...prev, r.id]
                                : prev.filter((id) => id !== r.id)
                            );
                          }}
                        />
                        {r.name} (rank {r.rank})
                      </label>
                    ))}
                  </div>
                )}
                <input
                  value={blacklistReason}
                  onChange={(e) => setBlacklistReason(e.target.value)}
                  placeholder="Reason (optional)"
                  className="w-full h-9 px-3 rounded-lg border border-line bg-surface-subtle text-sm"
                />
                <Button type="button" onClick={() => void saveBlacklist()}>
                  Save blacklist
                </Button>
              </div>
            )}
          </div>

          <div className="surface-card rounded-xl border border-line overflow-hidden">
            <table className="w-full text-sm">
              <thead className="text-xs text-content-3 border-b border-line">
                <tr>
                  <th className="text-left p-3">Group</th>
                  <th className="text-left p-3">Mode</th>
                  <th className="text-left p-3">Roles</th>
                  <th className="p-3" />
                </tr>
              </thead>
              <tbody>
                {blacklists.map((b) => (
                  <tr key={b.id} className="border-b border-line/50">
                    <td className="p-3">{b.groupName}</td>
                    <td className="p-3 text-content-2">{b.mode}</td>
                    <td className="p-3 text-content-3 text-xs">
                      {b.mode === "full_group"
                        ? "All"
                        : `${b.blockedRoleIds.length} roles`}
                    </td>
                    <td className="p-3">
                      <button
                        type="button"
                        className="text-xs text-red-400 hover:underline"
                        onClick={async () => {
                          try {
                            await adminFetch(`/api/admin/blacklist/${b.id}`, {
                              method: "DELETE",
                            });
                            void loadBlacklists();
                          } catch (e) {
                            setError(e instanceof Error ? e.message : "Remove failed");
                          }
                        }}
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "force-sync" && (
        <div className="surface-card rounded-xl border border-line p-6 space-y-4 max-w-lg">
          <p className="text-sm text-content-2">
            Re-sync every registered user from Roblox. Runs in the background with throttling.
          </p>
          {forceProgress && (
            <p className="text-sm text-content-1 font-mono">
              {forceProgress.status === "running" ? "Syncing..." : forceProgress.status}:{" "}
              {forceProgress.usersProcessed}/{forceProgress.usersTotal} users
            </p>
          )}
          <Button
            type="button"
            onClick={async () => {
              if (!confirm("Force sync ALL users? This may take a long time.")) return;
              await adminAction("/api/admin/force-sync");
              void loadForceSync();
            }}
            disabled={forceProgress?.status === "running"}
          >
            Force sync all registered users
          </Button>
        </div>
      )}

      {tab === "ip-bans" && (
        <div className="space-y-4">
          <div className="surface-card rounded-xl border border-line p-4 flex flex-wrap gap-3">
            <input
              value={ipInput}
              onChange={(e) => setIpInput(e.target.value)}
              placeholder="IP address"
              className="h-9 px-3 rounded-lg border border-line bg-surface-subtle text-sm flex-1 min-w-[140px]"
            />
            <input
              value={ipReason}
              onChange={(e) => setIpReason(e.target.value)}
              placeholder="Reason"
              className="h-9 px-3 rounded-lg border border-line bg-surface-subtle text-sm flex-1 min-w-[140px]"
            />
            <Button
              type="button"
              onClick={async () => {
                const ok = await adminAction("/api/admin/ip-bans", {
                  ip: ipInput,
                  reason: ipReason,
                  duration: "permanent",
                });
                if (ok) {
                  setIpInput("");
                  setIpReason("");
                  void loadIpBans();
                }
              }}
            >
              Block IP
            </Button>
          </div>
          <div className="surface-card rounded-xl border border-line overflow-hidden">
            <table className="w-full text-sm">
              <thead className="text-xs text-content-3 border-b border-line">
                <tr>
                  <th className="text-left p-3">IP</th>
                  <th className="text-left p-3">Reason</th>
                  <th className="text-left p-3">Status</th>
                  <th className="p-3" />
                </tr>
              </thead>
              <tbody>
                {ipBans.map((b) => (
                  <tr key={b.ip} className="border-b border-line/50">
                    <td className="p-3 font-mono text-xs">{b.ip}</td>
                    <td className="p-3 text-content-2">{b.reason}</td>
                    <td className="p-3 text-content-3">{b.active ? "Active" : "Expired"}</td>
                    <td className="p-3">
                      <button
                        type="button"
                        className="text-xs text-accent"
                        onClick={async () => {
                          try {
                            await adminFetch(
                              `/api/admin/ip-bans?ip=${encodeURIComponent(b.ip)}`,
                              { method: "DELETE" }
                            );
                            void loadIpBans();
                          } catch (e) {
                            setError(e instanceof Error ? e.message : "Remove failed");
                          }
                        }}
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
