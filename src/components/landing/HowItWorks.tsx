"use client";

import { motion } from "framer-motion";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { BackgroundDecor } from "@/components/ui/BackgroundDecor";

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
      "Get a clean profile at devfolio.lol/users/you. Live stats, rich previews on Discord and Twitter.",
  },
];

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="relative py-10 sm:py-12 px-4 sm:px-6 border-b border-line overflow-hidden"
    >
      <BackgroundDecor />

      <div className="relative z-10 max-w-5xl mx-auto">
        <SectionLabel>Getting started</SectionLabel>
        <h2 className="font-display font-bold text-section text-content-1 mb-8">
          How it works
        </h2>

        <div className="grid md:grid-cols-3 gap-6 md:gap-5 relative">
          <div
            className="hidden md:block absolute top-8 left-[12%] right-[12%] h-px bg-line -z-10 pointer-events-none"
            aria-hidden
          />

          {STEPS.map((step, i) => (
            <motion.div
              key={step.num}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ delay: i * 0.08 }}
              className="relative z-10 md:pt-2"
            >
              <span className="font-display text-[3rem] leading-none font-bold text-content-3/40 select-none">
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
