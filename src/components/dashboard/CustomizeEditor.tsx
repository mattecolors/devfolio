"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { CustomizeLivePreview } from "@/components/dashboard/CustomizeLivePreview";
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

  return (
    <div className="grid lg:grid-cols-2 gap-8">
      <div className="space-y-6">
        <div>
          <h1 className="font-display font-semibold text-[clamp(1.75rem,3.6vw,2.4rem)] tracking-[-0.04em] leading-tight text-content-1">
            Customize
          </h1>
          <p className="text-sm text-content-2 mt-1">
            Changes apply to your public profile instantly.
          </p>
        </div>

        <section className="space-y-3">
          <h2 className="text-[11px] text-content-3 uppercase tracking-[0.2em]">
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
                className={`group relative overflow-hidden rounded-2xl border p-2 text-left transition-all duration-300 hover:-translate-y-0.5 ${
                  presetKey === key ? "border-accent shadow-[0_0_0_3px_var(--accent-subtle)]" : "border-line hover:border-content-3"
                }`}
              >
                <div
                  className="relative w-full h-16 rounded-xl overflow-hidden"
                  style={{ backgroundColor: THEME_PRESETS[key].bgColor }}
                >
                  <div
                    className="absolute -right-4 -top-6 w-20 h-20 rounded-full opacity-60 blur-xl"
                    style={{ backgroundColor: THEME_PRESETS[key].accentColor }}
                  />
                  <div className="absolute left-2.5 bottom-2.5 right-2.5 flex items-center gap-1.5">
                    <span className="w-6 h-6 rounded-full" style={{ backgroundColor: THEME_PRESETS[key].accentColor }} />
                    <span
                      className="flex-1 h-1.5 rounded-full"
                      style={{ backgroundColor: THEME_PRESETS[key].light ? "#00000018" : "#ffffff22" }}
                    />
                  </div>
                </div>
                <span className="block px-1 pt-2 pb-0.5 text-[12.5px] font-medium text-content-1">
                  {THEME_PRESETS[key].name}
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-[11px] text-content-3 uppercase tracking-[0.2em]">
            Layout
          </h2>
          <div className="flex flex-wrap gap-2">
            {LAYOUTS.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => setTheme((t) => ({ ...t, layout: l.id }))}
                className={`px-3 py-1.5 rounded-xl text-sm border ${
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
          <h2 className="text-[11px] text-content-3 uppercase tracking-[0.2em]">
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
              className="flex-1 h-10 px-3 rounded-xl bg-surface-raised border border-line text-sm font-mono"
            />
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-[11px] text-content-3 uppercase tracking-[0.2em]">
            Card style
          </h2>
          <div className="flex flex-wrap gap-2">
            {CARD_STYLES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setTheme((t) => ({ ...t, cardStyle: c.id }))}
                className={`px-3 py-1.5 rounded-xl text-sm border ${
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
          <h2 className="text-[11px] text-content-3 uppercase tracking-[0.2em]">
            Font
          </h2>
          <div className="flex flex-wrap gap-2">
            {FONT_PAIRS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setTheme((t) => ({ ...t, fontPair: f.id }))}
                className={`px-3 py-1.5 rounded-xl text-sm border ${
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
            className="w-full px-3 py-2 rounded-xl bg-surface-raised border border-line text-sm text-content-1 resize-none"
          />
        </section>

        <section className="space-y-2">
          <label className="text-xs text-content-3">
            Tagline ({tagline.length}/80)
          </label>
          <input
            value={tagline}
            onChange={(e) => setTagline(e.target.value.slice(0, 80))}
            className="w-full h-10 px-3 rounded-xl bg-surface-raised border border-line text-sm text-content-1"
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
        <CustomizeLivePreview
          theme={theme}
          bio={bio}
          tagline={tagline}
          slug={slug}
          avatarUrl={avatarUrl}
          displayName={displayName}
        />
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
