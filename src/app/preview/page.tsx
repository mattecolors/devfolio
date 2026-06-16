"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Navbar } from "@/components/landing/Navbar";
import { Button } from "@/components/ui/Button";
import { MobileNav } from "@/components/layout/MobileNav";

export default function PreviewLookupPage() {
  const [username, setUsername] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = username.trim();
    if (!trimmed) {
      setError("Enter your Roblox username");
      return;
    }
    if (!/^[a-zA-Z0-9_]{3,20}$/.test(trimmed)) {
      setError("Invalid Roblox username format");
      return;
    }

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

  return (
    <main className="noise-bg min-h-screen pb-16 sm:pb-0">
      <Navbar />

      <div className="flex items-center justify-center min-h-[80vh] px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md"
        >
          <div className="text-center mb-8">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-100">
              Preview your portfolio
            </h1>
            <p className="mt-2 text-slate-400 text-sm">
              Enter your Roblox username to see your games with live stats
            </p>
          </div>

          <form onSubmit={handleSubmit} className="card-default p-6 space-y-4">
            <div>
              <label
                htmlFor="username"
                className="block text-xs text-slate-500 uppercase tracking-wider mb-2"
              >
                Roblox Username
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 font-mono text-sm">
                  @
                </span>
                <input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    setError("");
                  }}
                  placeholder="YourUsername"
                  className="w-full h-12 pl-9 pr-4 rounded-xl bg-slate-850 border border-white/[0.08] text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-teal/50 focus:ring-1 focus:ring-teal/25 transition-all font-mono text-sm"
                  autoFocus
                />
              </div>
            </div>

            {error && (
              <p className="text-sm text-red-400">{error}</p>
            )}

            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={loading}
            >
              {loading ? "Looking up..." : "Generate preview"}
            </Button>
          </form>
        </motion.div>
      </div>

      <MobileNav />
    </main>
  );
}
