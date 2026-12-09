"use client";

import { useState, useEffect } from "react";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Footer } from "@/components/landing/Footer";
import { Segmented } from "@/components/ui/Segmented";
import { RobloxIcon } from "@/components/ui/RobloxIcon";
import { LogoMark } from "@/components/ui/LogoMark";
import { inputClass } from "@/components/ui/fields";
import { BadgeCheck, BarChart3, Link2, ArrowLeft } from "lucide-react";

interface LoginClientProps {
  authError?: string | null;
}

export function LoginClient({ authError }: LoginClientProps) {
  const [mode, setMode] = useState<"oauth" | "bio">("oauth");
  const [username, setUsername] = useState("");
  const [code, setCode] = useState("");
  const [generatedCode, setGeneratedCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authError) return;
    if (authError === "AccessDenied") {
      setError(
        "Sign-in was denied — usually a database or account setup error. Try bio verification, or try again in a moment."
      );
    } else if (authError === "AccountSuspended") {
      setError(
        "Your account has been suspended. Contact support if you believe this is a mistake."
      );
    } else if (authError === "Configuration") {
      setError(
        "Auth is misconfigured on the server. On Vercel, set AUTH_SECRET, ROBLOX_CLIENT_ID, ROBLOX_CLIENT_SECRET, and DATABASE_URL for this deployment environment. For preview deploys, also add the preview URL as a Roblox OAuth redirect, or use bio verification."
      );
    } else if (authError === "SessionInvalid") {
      setError(
        "Your session was invalid and has been cleared. Please sign in again."
      );
    } else {
      setError(`Sign-in failed (${authError}). Please try again.`);
    }
  }, [authError]);

  const handleRobloxSignIn = () => {
    signIn("roblox", { callbackUrl: "/dashboard" });
  };

  const handleStartBio = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/bio/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(
          data.detail
            ? `${data.error ?? "Failed to start verification"} — ${data.detail}`
            : (data.error ?? "Failed to start verification")
        );
        return;
      }
      setGeneratedCode(data.code);
      setCode(data.code);
    } catch {
      setError("Network error — try again");
    } finally {
      setLoading(false);
    }
  };

  const handleBioVerify = async () => {
    setLoading(true);
    setError(null);
    const result = await signIn("bio-verify", {
      username,
      code,
      redirect: false,
    });
    setLoading(false);
    if (result?.error) {
      setError(
        "Verification failed — make sure the code is in your Roblox bio"
      );
      return;
    }
    window.location.href = "/dashboard";
  };

  return (
    <div className="min-h-[calc(100dvh-3.5rem)] bg-surface flex flex-col">
      <div className="flex-1 grid lg:grid-cols-2">
        <div className="relative flex items-center justify-center px-4 py-14">
        <div className="w-full max-w-md df-rise">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm text-content-3 hover:text-content-1 mb-10 transition-colors"
          >
            <ArrowLeft size={15} /> Back
          </Link>

          <LogoMark className="w-11 h-11 mb-6" />
          <h1 className="font-display font-semibold text-[clamp(2rem,4vw,2.6rem)] leading-[1.05] tracking-[-0.04em] text-content-1 mb-3">
            Claim your DevFolio
          </h1>
          <p className="text-[15px] text-content-2 mb-8 leading-relaxed">
            Sign in to manage your portfolio, customize your page, and share it with the world.
          </p>

          <Segmented
            value={mode}
            onChange={(v) => {
              setMode(v);
              setError(null);
            }}
            options={[
              { value: "oauth", label: "Roblox sign-in" },
              { value: "bio", label: "Bio code" },
            ]}
            className="mb-6 flex w-full [&>button]:flex-1"
          />

          {mode === "oauth" ? (
            <div className="space-y-4">
              <button
                type="button"
                onClick={handleRobloxSignIn}
                className="w-full h-12 rounded-full bg-content-1 text-surface font-medium text-[15px] inline-flex items-center justify-center gap-2.5 hover:opacity-90 active:scale-[0.98] transition-all shadow-[0_14px_40px_-16px_rgba(0,0,0,0.6)]"
              >
                <RobloxIcon color="ffffff" className="w-[18px] h-[18px] dark:hidden" />
                <RobloxIcon color="0b0c10" className="w-[18px] h-[18px] hidden dark:block" />
                Continue with Roblox
              </button>
              <p className="text-xs text-content-3 text-center">
                Uses Roblox OAuth. Don&apos;t have OAuth set up? Use{" "}
                <button
                  type="button"
                  onClick={() => setMode("bio")}
                  className="text-accent hover:underline"
                >
                  bio verification
                </button>{" "}
                instead.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="roblox-username"
                  className="text-xs text-content-3 mb-1.5 block"
                >
                  Roblox username
                </label>
                <input
                  id="roblox-username"
                  type="text"
                  placeholder="YourUsername"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className={`${inputClass} font-mono`}
                />
              </div>

              {!generatedCode ? (
                <Button
                  type="button"
                  className="w-full"
                  disabled={loading || !username}
                  onClick={handleStartBio}
                >
                  {loading ? "Generating code..." : "Generate verification code"}
                </Button>
              ) : (
                <>
                  <div className="p-4 rounded-2xl bg-accent-subtle border border-line">
                    <p className="text-xs text-content-3 mb-2">
                      Paste this into your Roblox profile bio:
                    </p>
                    <code className="text-sm font-mono text-accent break-all">
                      {generatedCode}
                    </code>
                  </div>
                  <Button
                    type="button"
                    className="w-full"
                    disabled={loading}
                    onClick={handleBioVerify}
                  >
                    {loading ? "Checking your bio..." : "Verify & sign in"}
                  </Button>
                  <p className="text-xs text-content-3 text-center">
                    Remove the code from your bio after verifying — it&apos;s only
                    needed once.
                  </p>
                </>
              )}
            </div>
          )}

          {error && (
            <p className="mt-4 text-sm text-red-500 text-center rounded-xl bg-red-500/10 px-4 py-3">{error}</p>
          )}
        </div>
        </div>

        <div className="relative hidden lg:flex items-center justify-center overflow-hidden border-l border-line bg-surface-raised">
          <div className="absolute inset-0 blueprint" aria-hidden />
          <div
            className="absolute left-1/2 top-1/2 w-[700px] h-[700px] -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{ background: "radial-gradient(closest-side, var(--glow), transparent)" }}
            aria-hidden
          />
          <div className="relative w-full max-w-sm space-y-3 df-rise" style={{ ["--d" as string]: 150 }}>
            {[
              { icon: BarChart3, title: "Live stats", body: "Visits, players and ratings, straight from Roblox." },
              { icon: BadgeCheck, title: "Verified credits", body: "Group work confirmed so it's provably yours." },
              { icon: Link2, title: "One clean link", body: "devfolio.lol/users/you, with rich previews everywhere." },
            ].map(({ icon: Icon, title, body }, i) => (
              <div
                key={title}
                className="flex gap-4 rounded-2xl border border-line glass p-5 shadow-[0_20px_50px_-30px_rgba(0,0,0,0.6)]"
                style={{ transform: `translateX(${(i - 1) * 18}px) rotate(${(i - 1) * -1.5}deg)` }}
              >
                <span className="w-10 h-10 shrink-0 rounded-xl bg-accent-subtle text-accent flex items-center justify-center">
                  <Icon size={18} />
                </span>
                <div>
                  <div className="font-semibold text-content-1">{title}</div>
                  <div className="text-sm text-content-2 mt-0.5">{body}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
