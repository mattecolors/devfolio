"use client";

import { motion } from "framer-motion";
import { BadgeCheck, GripVertical, Link2, Lock } from "lucide-react";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { RobloxIcon } from "@/components/ui/RobloxIcon";
import { Reveal } from "@/components/ui/Reveal";

function ConnectArt() {
  return (
    <div className="flex flex-col items-center justify-center gap-3 h-full">
      <div className="w-full max-w-[220px] h-11 rounded-xl bg-content-1 text-surface flex items-center justify-center gap-2 text-[13px] font-medium shadow-lg">
        <RobloxIcon color="ffffff" className="dark:hidden" />
        <RobloxIcon color="0b0c10" className="hidden dark:block" />
        Continue with Roblox
      </div>
      <div className="flex items-center gap-2 text-[12px] text-content-3">
        <Lock size={12} /> OAuth or bio-code verification
      </div>
      <motion.div
        initial={{ scale: 0.6, opacity: 0 }}
        whileInView={{ scale: 1, opacity: 1 }}
        viewport={{ once: true }}
        transition={{ type: "spring", stiffness: 260, damping: 16, delay: 0.5 }}
        className="inline-flex items-center gap-1.5 h-7 px-3 rounded-full bg-accent-subtle text-accent text-[12px] font-medium"
      >
        <BadgeCheck size={14} /> It&apos;s really you
      </motion.div>
    </div>
  );
}

const GAMES = [
  { name: "Obby Tower", on: true, w: "78%" },
  { name: "Cafe Roleplay", on: true, w: "54%" },
  { name: "Test Place", on: false, w: "20%" },
];

function ImportArt() {
  return (
    <div className="flex flex-col gap-2 justify-center h-full">
      {GAMES.map((g, i) => (
        <motion.div
          key={g.name}
          initial={{ opacity: 0, x: -14 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.2 + i * 0.1, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="flex items-center gap-2.5 h-11 px-2.5 rounded-xl border border-line bg-surface"
        >
          <GripVertical size={14} className="text-content-3" />
          <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-accent to-[#7c9bff]" />
          <span className="flex-1 min-w-0">
            <span className="block text-[12.5px] text-content-1 truncate">{g.name}</span>
            <span className="block h-1 mt-1 rounded-full bg-surface-subtle overflow-hidden">
              <span className="block h-full bg-content-3 rounded-full" style={{ width: g.w }} />
            </span>
          </span>
          <span className={`w-8 h-[18px] rounded-full p-0.5 transition-colors ${g.on ? "bg-accent" : "bg-surface-subtle"}`}>
            <span className={`block w-3.5 h-3.5 rounded-full bg-white shadow transition-transform ${g.on ? "translate-x-3.5" : ""}`} />
          </span>
        </motion.div>
      ))}
    </div>
  );
}

function ShareArt() {
  return (
    <div className="flex flex-col gap-3 justify-center h-full">
      <div className="flex items-center gap-2 h-10 pl-3 pr-1 rounded-full border border-line bg-surface text-[12.5px]">
        <Link2 size={14} className="text-content-3" />
        <span className="font-mono text-content-1 truncate flex-1">devfolio.lol/users/you</span>
        <span className="h-8 px-3 inline-flex items-center rounded-full bg-accent text-accent-text text-[12px] font-medium">Copy</span>
      </div>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ delay: 0.45, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className="rounded-lg border-l-[3px] border-accent bg-surface p-3"
      >
        <div className="text-[11px] text-content-3">DevFolio</div>
        <div className="text-[13px] font-semibold text-accent mt-0.5">you — Roblox Developer</div>
        <div className="text-[12px] text-content-2 mt-1">8 games · live stats · verified</div>
        <div className="mt-2 h-12 rounded-md bg-gradient-to-r from-[color-mix(in_srgb,var(--accent)_40%,transparent)] via-[#7c9bff]/30 to-transparent" />
      </motion.div>
    </div>
  );
}

const STEPS = [
  {
    num: "01",
    title: "Connect your account",
    description: "Sign in with Roblox OAuth or verify ownership with a bio code. We confirm it's really you.",
    Art: ConnectArt,
  },
  {
    num: "02",
    title: "Import your games",
    description: "We pull your public games automatically. Pick which ones to showcase, reorder, and curate.",
    Art: ImportArt,
  },
  {
    num: "03",
    title: "Share your page",
    description: "One clean link with live stats and rich previews on Discord and Twitter.",
    Art: ShareArt,
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="relative py-16 sm:py-24 px-4 sm:px-6 border-b border-line overflow-hidden scroll-mt-16">
      <div className="absolute inset-0 blueprint opacity-60 pointer-events-none" aria-hidden />

      <div className="relative z-10 max-w-6xl mx-auto">
        <Reveal className="mb-12">
          <SectionLabel>Getting started</SectionLabel>
          <h2 className="font-display font-semibold text-content-1 tracking-[-0.035em] leading-[1.05] text-[clamp(2rem,4.2vw,3.25rem)]">
            Live in about a minute.
          </h2>
        </Reveal>

        <div className="relative grid md:grid-cols-3 gap-4">
          <svg className="hidden md:block absolute -top-6 left-0 w-full h-4 overflow-visible" aria-hidden>
            <motion.line
              x1="16%" y1="8" x2="84%" y2="8"
              stroke="var(--accent)" strokeWidth="1.5" strokeDasharray="4 6"
              initial={{ pathLength: 0, opacity: 0 }}
              whileInView={{ pathLength: 1, opacity: 0.6 }}
              viewport={{ once: true }}
              transition={{ duration: 1.6, ease: [0.16, 1, 0.3, 1] }}
            />
          </svg>

          {STEPS.map(({ num, title, description, Art }, i) => (
            <Reveal key={num} delay={i * 0.1}>
              <div className="h-full rounded-2xl border border-line bg-surface-raised overflow-hidden flex flex-col">
                <div className="h-56 p-6 border-b border-line bg-[color-mix(in_srgb,var(--bg-subtle)_40%,transparent)]">
                  <Art />
                </div>
                <div className="p-6">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-[12px] text-accent">{num}</span>
                    <h3 className="font-display font-semibold text-[18px] text-content-1 tracking-tight">{title}</h3>
                  </div>
                  <p className="mt-2 text-[14.5px] text-content-2 leading-relaxed">{description}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
