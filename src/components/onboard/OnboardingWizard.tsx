"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { THEME_PRESETS } from "@/lib/theme";
import { profilePath } from "@/lib/profile-path";
import {
  GameImportControls,
  type ImportGameItem,
} from "@/components/dashboard/GameImportControls";

interface OnboardingWizardProps {
  displayName: string;
  avatarUrl: string;
  slug: string;
  initialGameCount: number;
}

type Step = "welcome" | "import" | "customize" | "live";

export function OnboardingWizard({
  displayName,
  avatarUrl,
  slug,
  initialGameCount,
}: OnboardingWizardProps) {
  const router = useRouter();
  const [step, setStep] = useState<Step>("welcome");
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<string | null>(null);
  const [gameCount, setGameCount] = useState(initialGameCount);
  const [importGames, setImportGames] = useState<ImportGameItem[]>([]);
  const [accentColor, setAccentColor] = useState(THEME_PRESETS.midnight.accentColor);
  const [tagline, setTagline] = useState("");
  const [saving, setSaving] = useState(false);

  const syncGames = async () => {
    setSyncing(true);
    setSyncResult(null);
    try {
      const res = await fetch("/api/sync", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setSyncResult(
          data.detail
            ? `${data.error ?? "Sync failed"} — ${data.detail}`
            : (data.error ?? "Sync failed")
        );
        return;
      }
      setGameCount(data.totalGames ?? gameCount);
      setSyncResult(
        `Imported ${data.totalGames} games (${data.gamesCreated} new, ${data.gamesUpdated} updated)`
      );
      const gamesRes = await fetch("/api/games");
      if (gamesRes.ok) {
        const gamesData = await gamesRes.json();
        setImportGames(
          gamesData.games.map(
            (g: {
              id: string;
              title: string;
              thumbnailUrl: string | null;
              isGroupGame: boolean;
              groupName: string | null;
              visits: number;
              isVisible: boolean;
            }) => ({
              id: g.id,
              title: g.title,
              thumbnailUrl: g.thumbnailUrl,
              isGroupGame: g.isGroupGame,
              groupName: g.groupName,
              visits: g.visits,
              isVisible: g.isVisible,
            })
          )
        );
      }
    } catch {
      setSyncResult("Sync failed — try again");
    } finally {
      setSyncing(false);
    }
  };

  const saveTheme = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/user/theme", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accentColor,
          tagline,
          theme: { accentColor, tagline },
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        setSyncResult(data.error ?? "Could not save theme");
        return;
      }
      setStep("live");
    } catch {
      setStep("live");
    } finally {
      setSaving(false);
    }
  };

  const saveImportSelection = async () => {
    if (importGames.length === 0) return true;
    const res = await fetch("/api/games/bulk-visibility", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        updates: importGames.map((g) => ({ id: g.id, isVisible: g.isVisible })),
      }),
    });
    return res.ok;
  };

  const handleContinueFromImport = async () => {
    await saveImportSelection();
    setStep("customize");
  };

  const selectedCount = importGames.filter((g) => g.isVisible).length;

  const steps: Step[] = ["welcome", "import", "customize", "live"];
  const stepIndex = steps.indexOf(step);

  return (
    <div className="relative min-h-[calc(100dvh-3.5rem)] bg-surface flex flex-col overflow-hidden">
      <div className="absolute inset-0 blueprint pointer-events-none" aria-hidden />
      <div className="absolute left-1/2 top-1/3 w-[900px] h-[700px] -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none" style={{ background: "radial-gradient(closest-side, var(--glow), transparent)" }} aria-hidden />
      <div className="relative border-b border-line px-4 py-4 glass">
        <div className="max-w-lg mx-auto flex justify-end">
          <div className="flex gap-1">
            {steps.map((s, i) => (
              <div
                key={s}
                className={`h-1.5 rounded-full transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                  i === stepIndex ? "w-10 bg-accent" : i < stepIndex ? "w-5 bg-accent" : "w-5 bg-line"
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      <main className="relative flex-1 flex items-center justify-center px-4 py-12">
        <div key={step} className="max-w-lg w-full df-rise">
          {step === "welcome" && (
            <div className="text-center space-y-6">
              <div className="flex justify-center">
                {avatarUrl ? (
                  <Image
                    src={avatarUrl}
                    alt=""
                    width={80}
                    height={80}
                    className="rounded-full"
                    unoptimized
                  />
                ) : (
                  <div className="w-20 h-20 rounded-full bg-surface-subtle" />
                )}
              </div>
              <h1 className="font-display font-semibold text-[clamp(1.75rem,3.6vw,2.4rem)] tracking-[-0.04em] leading-tight text-content-1">
                Welcome, {displayName}
              </h1>
              <p className="text-content-2 text-sm leading-relaxed">
                Let&apos;s set up your DevFolio in a few quick steps — import
                your Roblox games, pick a theme, and go live.
              </p>
              <Button type="button" onClick={() => setStep("import")}>
                Get started
              </Button>
            </div>
          )}

          {step === "import" && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display font-semibold text-[clamp(1.75rem,3.6vw,2.4rem)] tracking-[-0.04em] leading-tight text-content-1">
                  Import your games
                </h1>
                <p className="text-sm text-content-2 mt-2">
                  We&apos;ll pull your public Roblox games automatically. You can
                  reorder and hide games later in the dashboard.
                </p>
              </div>

              <div className="surface-card p-5">
                {gameCount > 0 ? (
                  <p className="text-content-1 font-medium text-center">
                    {gameCount}{" "}games synced
                    {importGames.length > 0 && (
                      <span className="text-content-3 font-normal">
                        {" "}
                        · {selectedCount} selected for your portfolio
                      </span>
                    )}
                  </p>
                ) : (
                  <p className="text-content-3 text-sm text-center">
                    No games imported yet
                  </p>
                )}
                <div className="flex justify-center mt-4">
                  <Button
                    type="button"
                    onClick={syncGames}
                    disabled={syncing}
                  >
                    {syncing ? "Syncing..." : "Sync from Roblox"}
                  </Button>
                </div>
                {syncResult && (
                  <p className="text-xs text-content-2 mt-3 text-center">{syncResult}</p>
                )}
              </div>

              {importGames.length > 0 && (
                <GameImportControls
                  games={importGames}
                  onChange={setImportGames}
                />
              )}

              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="ghost"
                  className="border border-line"
                  onClick={() => setStep("welcome")}
                >
                  Back
                </Button>
                <Button
                  type="button"
                  onClick={() => void handleContinueFromImport()}
                  disabled={gameCount === 0 || selectedCount === 0}
                >
                  Continue
                </Button>
              </div>
            </div>
          )}

          {step === "customize" && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display font-semibold text-[clamp(1.75rem,3.6vw,2.4rem)] tracking-[-0.04em] leading-tight text-content-1">
                  Make it yours
                </h1>
                <p className="text-sm text-content-2 mt-2">
                  Pick an accent color and tagline. You can fine-tune everything
                  later in Customize.
                </p>
              </div>

              <div className="grid grid-cols-5 gap-2">
                {(
                  ["midnight", "aurora", "ember", "glacier", "paper"] as const
                ).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setAccentColor(THEME_PRESETS[key].accentColor)}
                    className="rounded-xl p-2 border border-line hover:border-accent"
                    style={{
                      borderColor:
                        accentColor === THEME_PRESETS[key].accentColor
                          ? THEME_PRESETS[key].accentColor
                          : undefined,
                    }}
                  >
                    <div
                      className="w-full h-6 rounded"
                      style={{ backgroundColor: THEME_PRESETS[key].accentColor }}
                    />
                  </button>
                ))}
              </div>

              <div>
                <label className="text-xs text-content-3">Tagline</label>
                <input
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value.slice(0, 80))}
                  placeholder="Roblox developer & game designer"
                  className="w-full mt-1 h-10 px-3 rounded-xl bg-surface-raised border border-line text-sm"
                />
              </div>

              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="ghost"
                  className="border border-line"
                  onClick={() => setStep("import")}
                >
                  Back
                </Button>
                <Button type="button" onClick={saveTheme} disabled={saving}>
                  {saving ? "Saving..." : "Continue"}
                </Button>
              </div>
            </div>
          )}

          {step === "live" && (
            <div className="text-center space-y-6">
              <div className="text-4xl">🎉</div>
              <h1 className="font-display font-semibold text-[clamp(1.75rem,3.6vw,2.4rem)] tracking-[-0.04em] leading-tight text-content-1">
                You&apos;re live!
              </h1>
              <p className="text-content-2 text-sm">
                Your portfolio is ready at{" "}
                <span className="font-mono text-accent">
                  devfolio.lol{profilePath(slug)}
                </span>
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Link href={profilePath(slug)}>
                  <Button>View your profile</Button>
                </Link>
                <Button
                  type="button"
                  variant="ghost"
                  className="border border-line"
                  onClick={() => router.push("/dashboard")}
                >
                  Go to dashboard
                </Button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
