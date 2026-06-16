"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/Button";

export function HeroSection() {
  const [username, setUsername] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();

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
    router.push(`/preview/${trimmed}`);
  };

  return (
    <section className="relative min-h-[90vh] flex items-center justify-center noise-bg overflow-hidden pt-14">
      <div className="absolute inset-0 bg-gradient-to-b from-teal/[0.03] via-transparent to-transparent" />
      <div
        className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[600px] rounded-full opacity-20 blur-[120px]"
        style={{ background: "radial-gradient(circle, #00d4aa, transparent 70%)" }}
      />

      <div className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <p className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass text-xs text-slate-400 mb-8">
            <span className="w-1.5 h-1.5 rounded-full bg-teal animate-pulse" />
            Portfolio platform for Roblox developers
          </p>

          <h1 className="font-display text-4xl sm:text-6xl lg:text-7xl font-bold tracking-tight text-balance">
            Your games deserve a{" "}
            <span className="gradient-text">real portfolio</span>
          </h1>

          <p className="mt-6 text-lg sm:text-xl text-slate-400 max-w-xl mx-auto text-balance leading-relaxed">
            Showcase your Roblox games with live stats, verified contributions,
            and a shareable profile at{" "}
            <span className="font-mono text-teal">devfolio.gg/you</span>
          </p>
        </motion.div>

        <motion.form
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          onSubmit={handleSubmit}
          className="mt-10 flex flex-col sm:flex-row items-center gap-3 max-w-md mx-auto"
        >
          <div className="relative w-full">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 font-mono text-sm">
              @
            </span>
            <input
              type="text"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                setError("");
              }}
              placeholder="Roblox username"
              className="w-full h-12 pl-9 pr-4 rounded-xl bg-slate-850 border border-white/[0.08] text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-teal/50 focus:ring-1 focus:ring-teal/25 transition-all font-mono text-sm"
            />
          </div>
          <Button type="submit" size="lg" className="w-full sm:w-auto whitespace-nowrap">
            Claim your page
          </Button>
        </motion.form>

        {error && (
          <p className="mt-2 text-sm text-red-400">{error}</p>
        )}

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-4 text-xs text-slate-600"
        >
          Free · No sign-up required for preview · Takes 30 seconds
        </motion.p>
      </div>
    </section>
  );
}
