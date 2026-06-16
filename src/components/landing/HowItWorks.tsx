"use client";

import { motion } from "framer-motion";
import { SectionLabel } from "@/components/ui/SectionLabel";

const STEPS = [
  {
    num: "01",
    title: "Connect your account",
    description:
      "Sign in with Roblox OAuth or verify ownership with a bio code. We confirm it's really you.",
  },
  {
    num: "02",
    title: "Import your games",
    description:
      "We pull your public games automatically. Pick which ones to showcase, reorder, and curate.",
  },
  {
    num: "03",
    title: "Share your page",
    description:
      "Get a clean profile at devfolio.gg/you. Live stats, rich previews on Discord and Twitter.",
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="py-14 sm:py-16 px-4 sm:px-6 border-b border-line">
      <div className="max-w-5xl mx-auto">
        <SectionLabel>Getting started</SectionLabel>
        <h2 className="font-display font-bold text-section text-content-1 mb-10">
          How it works
        </h2>

        <div className="grid md:grid-cols-3 gap-8 md:gap-6 relative">
          {/* Connecting line + dots */}
          <div className="hidden md:flex absolute top-6 left-[12%] right-[12%] items-center">
            <div className="flex-1 h-px bg-line" />
            <div className="w-1.5 h-1.5 rounded-full bg-line mx-1 shrink-0" />
            <div className="flex-1 h-px bg-line" />
            <div className="w-1.5 h-1.5 rounded-full bg-line mx-1 shrink-0" />
            <div className="flex-1 h-px bg-line" />
          </div>

          {STEPS.map((step, i) => (
            <motion.div
              key={step.num}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ delay: i * 0.08 }}
              className="relative md:pt-2"
            >
              <span className="font-display text-[3rem] leading-none font-bold text-content-3/50 select-none">
                {step.num}
              </span>
              <h3 className="font-display font-semibold text-lg text-content-1 mt-1 mb-1.5">
                {step.title}
              </h3>
              <p className="text-[15px] text-content-2 leading-[1.7]">
                {step.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
