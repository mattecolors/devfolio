"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Github,
  Globe,
  MessageCircle,
  Twitter,
  Youtube,
  CheckCircle2,
  Link2,
  Unlink,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import {
  SOCIAL_PLATFORMS,
  socialDisplayLabel,
  type SocialPlatformConfig,
} from "@/lib/social-links";
import type { SocialConnection, SocialPlatformId } from "@/types";
import { cn } from "@/lib/utils";

const ICONS = {
  github: Github,
  discord: MessageCircle,
  twitter: Twitter,
  youtube: Youtube,
  website: Globe,
} as const;

interface SocialConnectionsEditorProps {
  initialLinks: Partial<Record<SocialPlatformId, SocialConnection>>;
  oauthAvailable: Partial<Record<SocialPlatformId, boolean>>;
}

function platformTileClass(id: SocialPlatformId, active: boolean, verified: boolean) {
  const base =
    "w-12 h-12 rounded-xl border flex items-center justify-center transition-all";
  if (active && verified) {
    return cn(base, "border-accent/50 bg-accent/10 text-accent");
  }
  if (active) {
    return cn(base, "border-line bg-surface-subtle text-content-1");
  }
  return cn(
    base,
    "border-line bg-surface-raised text-content-3 hover:text-content-1 hover:border-content-3/40"
  );
}

export function SocialConnectionsEditor({
  initialLinks,
  oauthAvailable,
}: SocialConnectionsEditorProps) {
  const searchParams = useSearchParams();
  const [links, setLinks] =
    useState<Partial<Record<SocialPlatformId, SocialConnection>>>(initialLinks);
  const [activePlatform, setActivePlatform] = useState<SocialPlatformId | null>(
    null
  );
  const [input, setInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refreshLinks = useCallback(async () => {
    const res = await fetch("/api/user/social");
    if (res.ok) {
      const data = await res.json();
      setLinks(data.links ?? {});
    }
  }, []);

  useEffect(() => {
    const connected = searchParams.get("social_connected");
    const socialError = searchParams.get("social_error");
    if (connected) {
      setMessage(
        `${connected.charAt(0).toUpperCase() + connected.slice(1)} connected and verified!`
      );
      void refreshLinks();
    } else if (socialError) {
      setError(
        socialError === "denied"
          ? "Connection cancelled."
          : "Could not verify that account. Try again or add a link manually."
      );
    }
  }, [searchParams, refreshLinks]);

  const openPlatform = (platform: SocialPlatformId) => {
    setActivePlatform(platform);
    setInput("");
    setError(null);
    setMessage(null);
  };

  const saveManual = async (platform: SocialPlatformId) => {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/user/social", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ platform, value: input }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to save");
        return;
      }
      setLinks(data.links);
      setMessage(`${platform} link saved`);
      setActivePlatform(null);
      setInput("");
    } catch {
      setError("Network error");
    } finally {
      setSaving(false);
    }
  };

  const disconnect = async (platform: SocialPlatformId) => {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/user/social", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ platform, disconnect: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to disconnect");
        return;
      }
      setLinks(data.links);
      setMessage(`${platform} removed`);
      if (activePlatform === platform) setActivePlatform(null);
    } catch {
      setError("Network error");
    } finally {
      setSaving(false);
    }
  };

  const activeConfig = SOCIAL_PLATFORMS.find((p) => p.id === activePlatform);

  return (
    <div className="surface-card rounded-xl p-5 space-y-4">
      <div>
        <h2 className="text-sm font-medium text-content-1">
          Connected accounts
        </h2>
        <p className="text-xs text-content-3 mt-1 leading-relaxed">
          Add social links to your public profile. GitHub and Discord support
          OAuth verification when configured; other platforms use validated
          profile URLs (not ownership-verified).
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {SOCIAL_PLATFORMS.map((platform) => {
          const conn = links[platform.id];
          const Icon = ICONS[platform.id];
          return (
            <button
              key={platform.id}
              type="button"
              onClick={() => openPlatform(platform.id)}
              className={platformTileClass(
                platform.id,
                Boolean(conn),
                Boolean(conn?.verified)
              )}
              title={
                conn
                  ? `${platform.label}: ${socialDisplayLabel(conn, platform.id)}`
                  : `Add ${platform.label}`
              }
            >
              <Icon size={20} strokeWidth={1.75} />
            </button>
          );
        })}
      </div>

      {Object.keys(links).length > 0 && (
        <ul className="space-y-2">
          {SOCIAL_PLATFORMS.filter((p) => links[p.id]).map((platform) => {
            const conn = links[platform.id]!;
            const Icon = ICONS[platform.id];
            return (
              <li
                key={platform.id}
                className="flex items-center gap-3 py-2 px-3 rounded-lg bg-surface-subtle border border-line"
              >
                <Icon size={16} className="text-content-3 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-content-1 truncate">
                    {socialDisplayLabel(conn, platform.id)}
                  </p>
                  <p className="text-[10px] text-content-3">
                    {platform.label}
                    {conn.verified ? (
                      <span className="text-accent ml-1.5 inline-flex items-center gap-0.5">
                        <CheckCircle2 size={10} /> Verified
                      </span>
                    ) : (
                      <span className="ml-1.5">· Link only</span>
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => disconnect(platform.id)}
                  disabled={saving}
                  className="p-2 text-content-3 hover:text-red-400 transition-colors"
                  title="Disconnect"
                >
                  <Unlink size={14} />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {activeConfig && (
        <PlatformPanel
          config={activeConfig}
          connection={links[activeConfig.id]}
          input={input}
          onInputChange={setInput}
          oauthAvailable={Boolean(oauthAvailable[activeConfig.id])}
          saving={saving}
          onSave={() => saveManual(activeConfig.id)}
          onDisconnect={() => disconnect(activeConfig.id)}
          onClose={() => setActivePlatform(null)}
        />
      )}

      {message && (
        <p className="text-sm text-accent bg-accent-subtle px-3 py-2 rounded-lg">
          {message}
        </p>
      )}
      {error && (
        <p className="text-sm text-red-400 bg-red-500/10 px-3 py-2 rounded-lg">
          {error}
        </p>
      )}
    </div>
  );
}

function PlatformPanel({
  config,
  connection,
  input,
  onInputChange,
  oauthAvailable,
  saving,
  onSave,
  onDisconnect,
  onClose,
}: {
  config: SocialPlatformConfig;
  connection?: SocialConnection;
  input: string;
  onInputChange: (v: string) => void;
  oauthAvailable: boolean;
  saving: boolean;
  onSave: () => void;
  onDisconnect: () => void;
  onClose: () => void;
}) {
  const Icon = ICONS[config.id];

  return (
    <div className="rounded-xl border border-line bg-surface-raised p-4 space-y-3">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-lg border border-line bg-surface-subtle flex items-center justify-center shrink-0">
          <Icon size={18} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-content-1">{config.label}</p>
          <p className="text-xs text-content-3 mt-0.5">{config.description}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="text-xs text-content-3 hover:text-content-1"
        >
          Close
        </button>
      </div>

      {connection ? (
        <div className="space-y-2">
          <p className="text-sm text-content-2">
            Connected as{" "}
            <span className="font-mono text-content-1">
              {socialDisplayLabel(connection, config.id)}
            </span>
            {connection.verified && (
              <span className="text-verified text-xs ml-2">Verified ✓</span>
            )}
          </p>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="border border-line text-red-400 hover:text-red-300"
            onClick={onDisconnect}
            disabled={saving}
          >
            Disconnect
          </Button>
        </div>
      ) : (
        <>
          {oauthAvailable && (
            <a href={`/api/social/connect/${config.id}`}>
              <Button type="button" size="sm" className="w-full sm:w-auto gap-2">
                <Link2 size={14} />
                Connect {config.label}
              </Button>
            </a>
          )}
          <div className="space-y-2">
            <label className="text-xs text-content-3">
              {oauthAvailable ? "Or paste a link" : "Paste a link"}
            </label>
            <input
              value={input}
              onChange={(e) => onInputChange(e.target.value)}
              placeholder={config.manualPlaceholder}
              className="w-full h-10 px-3 rounded-lg bg-surface border border-line text-sm text-content-1 font-mono"
            />
            <p className="text-[10px] text-content-3">{config.manualHint}</p>
            <Button
              type="button"
              size="sm"
              onClick={onSave}
              disabled={saving || !input.trim()}
            >
              {saving ? "Saving..." : "Save link"}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
