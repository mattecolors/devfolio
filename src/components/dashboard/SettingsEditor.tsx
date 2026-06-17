"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";

interface SettingsEditorProps {
  initialSlug: string;
  initialIsPublic: boolean;
}

export function SettingsEditor({
  initialSlug,
  initialIsPublic,
}: SettingsEditorProps) {
  const [slug, setSlug] = useState(initialSlug);
  const [isPublic, setIsPublic] = useState(initialIsPublic);
  const [slugStatus, setSlugStatus] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [savingSlug, setSavingSlug] = useState(false);
  const [savingVisibility, setSavingVisibility] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const checkSlug = useCallback(async (value: string) => {
    if (value === initialSlug) {
      setSlugStatus(null);
      return;
    }
    if (!/^[a-z0-9_]{3,20}$/.test(value)) {
      setSlugStatus("3–20 chars, lowercase letters, numbers, underscore");
      return;
    }
    setChecking(true);
    try {
      const res = await fetch(
        `/api/user/slug?slug=${encodeURIComponent(value)}`
      );
      const data = await res.json();
      setSlugStatus(data.available ? "Available" : "Already taken");
    } catch {
      setSlugStatus("Could not check availability");
    } finally {
      setChecking(false);
    }
  }, [initialSlug]);

  useEffect(() => {
    const t = setTimeout(() => checkSlug(slug), 400);
    return () => clearTimeout(t);
  }, [slug, checkSlug]);

  const saveSlug = async () => {
    setSavingSlug(true);
    setMessage(null);
    try {
      const res = await fetch("/api/user/slug", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug }),
      });
      if (!res.ok) {
        const data = await res.json();
        setMessage(data.error ?? "Failed to update slug");
        return;
      }
      setMessage("Slug updated!");
    } catch {
      setMessage("Failed to update slug");
    } finally {
      setSavingSlug(false);
    }
  };

  const saveVisibility = async (next: boolean) => {
    setIsPublic(next);
    setSavingVisibility(true);
    try {
      await fetch("/api/user/theme", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPublic: next }),
      });
    } catch {
      setIsPublic(!next);
    } finally {
      setSavingVisibility(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="surface-card rounded-xl p-5 space-y-4">
        <div>
          <label className="text-xs text-content-3">Profile slug</label>
          <div className="flex gap-2 mt-2">
            <span className="text-sm text-content-3 self-center">
              devfolio.lol/users/
            </span>
            <input
              value={slug}
              onChange={(e) =>
                setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))
              }
              className="flex-1 h-10 px-3 rounded-lg bg-surface-raised border border-line text-sm font-mono"
            />
          </div>
          {slugStatus && (
            <p
              className={`text-xs mt-1 ${
                slugStatus === "Available" ? "text-accent" : "text-content-3"
              }`}
            >
              {checking ? "Checking..." : slugStatus}
            </p>
          )}
          <Button
            type="button"
            size="sm"
            className="mt-3"
            onClick={saveSlug}
            disabled={
              savingSlug ||
              slug === initialSlug ||
              slugStatus !== "Available"
            }
          >
            {savingSlug ? "Saving..." : "Update slug"}
          </Button>
        </div>

        <div>
          <label className="text-xs text-content-3">Visibility</label>
          <div className="flex gap-2 mt-2">
            <button
              type="button"
              onClick={() => saveVisibility(true)}
              disabled={savingVisibility}
              className={`px-4 py-2 rounded-lg text-sm border ${
                isPublic
                  ? "border-accent bg-accent-subtle text-content-1"
                  : "border-line text-content-3"
              }`}
            >
              Public
            </button>
            <button
              type="button"
              onClick={() => saveVisibility(false)}
              disabled={savingVisibility}
              className={`px-4 py-2 rounded-lg text-sm border ${
                !isPublic
                  ? "border-accent bg-accent-subtle text-content-1"
                  : "border-line text-content-3"
              }`}
            >
              Private
            </button>
          </div>
          <p className="text-xs text-content-3 mt-2">
            Private profiles are hidden from Explore and direct links show 404.
          </p>
        </div>
      </div>

      {message && <p className="text-sm text-accent">{message}</p>}

      <div className="surface-card rounded-xl p-5 border-red-500/20">
        <h2 className="text-sm font-medium text-content-1 mb-2">Danger zone</h2>
        <p className="text-xs text-content-3">
          Account deletion will be available in a future update.
        </p>
      </div>
    </div>
  );
}
