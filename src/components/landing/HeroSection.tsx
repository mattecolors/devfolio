"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/Button";
import { HeroPreviewCard } from "@/components/landing/HeroPreviewCard";
import { scrollToGetStarted } from "@/components/landing/NavLinks";

export function HeroSection() {
  const [username, setUsername] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const goToPreview = async (trimmed: string) => {
    setLoading(true);
    setError("");

    try {
      const res = await fetch(`/api/profile/${encodeURIComponent(trimmed)}`);
      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "User not found on Roblox");
        setLoading(false);
        return;
      }
      router.push(`/preview/${trimmed}`);
    } catch {
      setError("Something went wrong. Try again.");
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = username.trim();
    if (!trimmed) {
      setError("Enter your Roblox username");
      return;
    }
    if (!/^[a-zA-Z0-9_]{3,20}$/.test(trimmed)) {
      setError("Invalid Roblox username");
      return;
    }
    goToPreview(trimmed);
  };

  return (
    <section className="relative min-h-screen flex items-center pt-14 noise-texture border-b border-line">
      <div className="absolute inset-0 dot-grid pointer-events-none" />

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 w-full py-12">
        <div className="grid lg:grid-cols-2 gap-10 lg:gap-14 items-center">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="mx-auto lg:mx-0 w-full max-w-lg lg:max-w-none"
          >
            <p className="text-[11px] text-content-3 tracking-[0.2em] uppercase mb-4 text-center lg:text-left">
              Portfolio platform for Roblox developers
            </p>

            <h1 className="font-display font-bold text-hero text-content-1 text-center lg:text-left">
              Your games deserve
              <br />
              a real portfolio.
            </h1>

            <p className="mt-4 text-base sm:text-lg text-content-2 leading-[1.7] max-w-md mx-auto lg:mx-0 text-center lg:text-left">
              Showcase your games with live stats, verified contributions,
              and a shareable profile page. Built for devs, by devs.
            </p>

            <div
              id="get-started"
              className="mt-8 max-w-sm mx-auto lg:mx-0 scroll-mt-24"
            >
              <form onSubmit={handleSubmit} className="space-y-2">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      setError("");
                    }}
                    placeholder="@username"
                    className="flex-1 h-11 px-3 rounded-lg bg-surface-raised border border-line text-sm text-content-1 placeholder:text-content-3 focus:outline-none focus:border-content-3 transition-colors font-mono"
                    disabled={loading}
                  />
                  <Button type="submit" size="md" disabled={loading}>
                    {loading ? "..." : "Go"}
                  </Button>
                </div>
                {error && <p className="text-sm text-red-500">{error}</p>}
                <p className="text-xs text-content-3">
                  Enter your Roblox username to preview your portfolio
                </p>
              </form>

              <div className="mt-4 flex flex-wrap items-center justify-center lg:justify-start gap-4">
                <Button size="lg" onClick={() => scrollToGetStarted()}>
                  Claim your page
                </Button>
                <button
                  type="button"
                  onClick={() => goToPreview("builderman")}
                  className="text-[15px] text-content-2 hover:text-content-1 transition-colors duration-150"
                >
                  See an example →
                </button>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="hidden sm:flex justify-center lg:justify-end"
          >
            <HeroPreviewCard />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
