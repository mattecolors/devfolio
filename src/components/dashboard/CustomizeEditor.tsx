"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { THEME_PRESETS } from "@/lib/theme";
import { profilePath } from "@/lib/profile-path";
import type { LayoutType, CardStyle, FontPair, ProfileTheme } from "@/types";
import { DEFAULT_THEME } from "@/types";

interface CustomizeEditorProps {
  initialTheme: ProfileTheme;
  initialBio: string;
  initialTagline: string;
  slug: string;
  avatarUrl: string;
  displayName: string;
}

const LAYOUTS: { id: LayoutType; label: string }[] = [
  { id: "grid", label: "Grid" },
  { id: "bento", label: "Bento" },
  { id: "magazine", label: "Magazine" },
  { id: "minimal", label: "Minimal" },
];

const CARD_STYLES: { id: CardStyle; label: string }[] = [
  { id: "default", label: "Default" },
  { id: "glass", label: "Glass" },
  { id: "outlined", label: "Outlined" },
  { id: "elevated", label: "Elevated" },
];

const FONT_PAIRS: { id: FontPair; label: string }[] = [
  { id: "default", label: "Default" },
  { id: "mono", label: "Mono" },
  { id: "editorial", label: "Editorial" },
  { id: "clean", label: "Clean" },
];

export function CustomizeEditor({
  initialTheme,
  initialBio,
  initialTagline,
  slug,
  avatarUrl,
  displayName,
}: CustomizeEditorProps) {
  const [theme, setTheme] = useState({ ...DEFAULT_THEME, ...initialTheme });
  const [bio, setBio] = useState(initialBio);
  const [tagline, setTagline] = useState(initialTagline);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const applyPreset = (key: keyof typeof THEME_PRESETS) => {
    const preset = THEME_PRESETS[key];
    setTheme((t) => ({
      ...t,
      accentPreset: key === "paper" ? "custom" : (key as ProfileTheme["accentPreset"]),
      preset: key,
      accentColor: preset.accentColor,
      bgColor: preset.bgColor,
    }));
  };

  const save = async () => {
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch("/api/user/theme", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ theme, bio, tagline }),
      });
      if (!res.ok) throw new Error();
      setMessage("Saved!");
    } catch {
      setMessage("Failed to save");
    } finally {
      setSaving(false);
    }
  };

  const presetKey = (theme as { preset?: string }).preset ?? theme.accentPreset;
  const bgColor =
    (theme as { bgColor?: string }).bgColor ??
    THEME_PRESETS[presetKey as keyof typeof THEME_PRESETS]?.bgColor ??
    "#09090b";

  return (
    <div className="grid lg:grid-cols-2 gap-8">
      <div className="space-y-6">
        <div>
          <h1 className="font-display font-bold text-2xl text-content-1">
            Customize
          </h1>
          <p className="text-sm text-content-2 mt-1">
            Changes apply to your public profile instantly.
          </p>
        </div>

        <section className="space-y-3">
          <h2 className="text-xs text-content-3 uppercase tracking-wider">
            Theme presets
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {(
              Object.keys(THEME_PRESETS) as (keyof typeof THEME_PRESETS)[]
            ).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => applyPreset(key)}
                className="surface-card rounded-lg p-3 text-left hover:border-accent/50 transition-colors"
                style={{
                  borderColor:
                    presetKey === key ? THEME_PRESETS[key].accentColor : undefined,
                }}
              >
                <div
                  className="w-full h-8 rounded-md mb-2"
                  style={{ backgroundColor: THEME_PRESETS[key].bgColor }}
                />
                <span className="text-xs text-content-1">
                  {THEME_PRESETS[key].name}
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-xs text-content-3 uppercase tracking-wider">
            Layout
          </h2>
          <div className="flex flex-wrap gap-2">
            {LAYOUTS.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => setTheme((t) => ({ ...t, layout: l.id }))}
                className={`px-3 py-1.5 rounded-lg text-sm border ${
                  theme.layout === l.id
                    ? "border-accent bg-accent-subtle text-content-1"
                    : "border-line text-content-3"
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-xs text-content-3 uppercase tracking-wider">
            Accent color
          </h2>
          <div className="flex gap-2 items-center">
            <input
              type="color"
              value={theme.accentColor}
              onChange={(e) =>
                setTheme((t) => ({ ...t, accentColor: e.target.value }))
              }
              className="w-10 h-10 rounded cursor-pointer"
            />
            <input
              type="text"
              value={theme.accentColor}
              onChange={(e) =>
                setTheme((t) => ({ ...t, accentColor: e.target.value }))
              }
              className="flex-1 h-10 px-3 rounded-lg bg-surface-raised border border-line text-sm font-mono"
            />
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-xs text-content-3 uppercase tracking-wider">
            Card style
          </h2>
          <div className="flex flex-wrap gap-2">
            {CARD_STYLES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setTheme((t) => ({ ...t, cardStyle: c.id }))}
                className={`px-3 py-1.5 rounded-lg text-sm border ${
                  theme.cardStyle === c.id
                    ? "border-accent bg-accent-subtle"
                    : "border-line text-content-3"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-xs text-content-3 uppercase tracking-wider">
            Font
          </h2>
          <div className="flex flex-wrap gap-2">
            {FONT_PAIRS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setTheme((t) => ({ ...t, fontPair: f.id }))}
                className={`px-3 py-1.5 rounded-lg text-sm border ${
                  theme.fontPair === f.id
                    ? "border-accent bg-accent-subtle"
                    : "border-line text-content-3"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </section>

        <section className="space-y-2">
          <label className="text-xs text-content-3">
            Bio ({bio.length}/280)
          </label>
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value.slice(0, 280))}
            rows={3}
            className="w-full px-3 py-2 rounded-lg bg-surface-raised border border-line text-sm text-content-1 resize-none"
          />
        </section>

        <section className="space-y-2">
          <label className="text-xs text-content-3">
            Tagline ({tagline.length}/80)
          </label>
          <input
            value={tagline}
            onChange={(e) => setTagline(e.target.value.slice(0, 80))}
            className="w-full h-10 px-3 rounded-lg bg-surface-raised border border-line text-sm text-content-1"
          />
        </section>

        <Button type="button" onClick={save} disabled={saving}>
          {saving ? "Saving..." : "Save changes"}
        </Button>
        {message && (
          <p className="text-sm text-accent">{message}</p>
        )}
      </div>

      <div className="lg:sticky lg:top-20 h-fit">
        <p className="text-xs text-content-3 mb-3 uppercase tracking-wider">
          Live preview
        </p>
        <div
          className="rounded-xl border border-line overflow-hidden"
          style={{ backgroundColor: bgColor, color: theme.accentColor }}
        >
          <div className="p-6">
            <div className="flex items-center gap-3 mb-4">
              {avatarUrl && (
                <Image
                  src={avatarUrl}
                  alt=""
                  width={48}
                  height={48}
                  className="rounded-full"
                />
              )}
              <div>
                <p className="font-display font-bold text-lg" style={{ color: bgColor === "#f8f8fc" ? "#09090b" : "#fafafa" }}>
                  {displayName}
                </p>
                <p className="text-xs opacity-70">devfolio.lol/users/{slug}</p>
              </div>
            </div>
            {tagline && (
              <p className="text-sm opacity-80 mb-3" style={{ color: bgColor === "#f8f8fc" ? "#52525b" : "#a1a1aa" }}>
                {tagline}
              </p>
            )}
            <div
              className="rounded-lg p-3 mb-2"
              style={{
                backgroundColor:
                  theme.cardStyle === "glass"
                    ? "rgba(255,255,255,0.05)"
                    : bgColor === "#f8f8fc"
                      ? "#fff"
                      : "#18181b",
                border: `1px solid ${theme.accentColor}33`,
              }}
            >
              <div className="h-20 rounded bg-black/20 mb-2" />
              <p className="text-sm font-medium" style={{ color: bgColor === "#f8f8fc" ? "#09090b" : "#fafafa" }}>
                Sample Game
              </p>
              <p className="text-xs" style={{ color: theme.accentColor }}>
                Verified ✓
              </p>
            </div>
          </div>
        </div>
        <Link
          href={profilePath(slug)}
          className="text-sm text-accent mt-3 inline-block hover:underline"
        >
          View live profile →
        </Link>
      </div>
    </div>
  );
}
