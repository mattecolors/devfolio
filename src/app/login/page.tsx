"use client";

import { Suspense, useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { signIn, useSession } from "next-auth/react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Footer } from "@/components/landing/Footer";

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginPageFallback />}>
      <LoginPageContent />
    </Suspense>
  );
}

function LoginPageFallback() {
  return (
    <div className="min-h-[calc(100dvh-3.5rem)] bg-surface flex flex-col">
      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <p className="text-sm text-content-3">Loading...</p>
      </div>
      <Footer />
    </div>
  );
}

function LoginPageContent() {
  const searchParams = useSearchParams();
  const { status } = useSession();
  const [mode, setMode] = useState<"oauth" | "bio">("oauth");
  const [username, setUsername] = useState("");
  const [code, setCode] = useState("");
  const [generatedCode, setGeneratedCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (status !== "authenticated") return;
    const callbackUrl = searchParams.get("callbackUrl") ?? "/dashboard";
    const dest = callbackUrl.startsWith("/") ? callbackUrl : "/dashboard";
    // Full navigation avoids client-side redirect loops when middleware
    // and the client session are briefly out of sync.
    window.location.assign(dest);
  }, [status, searchParams]);

  useEffect(() => {
    const authError = searchParams.get("error");
    if (authError === "AccessDenied") {
      setError(
        "Sign-in was denied — usually a database or account setup error. Try bio verification, or try again in a moment."
      );
    } else if (authError === "AccountSuspended") {
      setError(
        "Your account has been suspended. Contact support if you believe this is a mistake."
      );
    } else if (authError) {
      setError(`Sign-in failed (${authError}). Please try again.`);
    }
  }, [searchParams]);

  if (status === "loading" || status === "authenticated") {
    return (
      <div className="min-h-[calc(100dvh-3.5rem)] bg-surface flex flex-col">
        <div className="flex-1 flex items-center justify-center px-4 py-12">
          <p className="text-sm text-content-3">
            {status === "authenticated" ? "Taking you to your dashboard..." : "Loading..."}
          </p>
        </div>
        <Footer />
      </div>
    );
  }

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
      <div className="flex-1 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <Link
          href="/"
          className="text-sm text-content-3 hover:text-content-1 mb-8 inline-block"
        >
          ← Back to DevFolio
        </Link>

        <h1 className="font-display font-bold text-2xl text-content-1 mb-2">
          Claim your DevFolio
        </h1>
        <p className="text-sm text-content-2 mb-8">
          Sign in to manage your portfolio, customize your page, and share it
          with the world.
        </p>

        <div className="flex gap-2 mb-6">
          <button
            type="button"
            onClick={() => {
              setMode("oauth");
              setError(null);
            }}
            className={`flex-1 h-9 rounded-lg text-sm border transition-colors ${
              mode === "oauth"
                ? "border-accent text-content-1 bg-accent-subtle"
                : "border-line text-content-3"
            }`}
          >
            Sign in with Roblox
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("bio");
              setError(null);
            }}
            className={`flex-1 h-9 rounded-lg text-sm border transition-colors ${
              mode === "bio"
                ? "border-accent text-content-1 bg-accent-subtle"
                : "border-line text-content-3"
            }`}
          >
            Verify with bio code
          </button>
        </div>

        {mode === "oauth" ? (
          <div className="space-y-4">
            <Button
              type="button"
              size="lg"
              className="w-full"
              onClick={handleRobloxSignIn}
            >
              Sign in with Roblox
            </Button>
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
                className="w-full h-11 px-3 rounded-lg bg-surface-raised border border-line text-sm text-content-1 font-mono"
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
                <div className="p-4 rounded-lg bg-surface-subtle border border-line">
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
          <p className="mt-4 text-sm text-red-500 text-center">{error}</p>
        )}
      </div>
      </div>
      <Footer />
    </div>
  );
}
