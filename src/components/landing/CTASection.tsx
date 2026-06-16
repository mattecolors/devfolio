"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/Button";

export function CTASection() {
  return (
    <section className="py-20 sm:py-28 px-4 sm:px-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="max-w-3xl mx-auto text-center card-elevated p-10 sm:p-14 relative overflow-hidden"
      >
        <div
          className="absolute inset-0 opacity-30"
          style={{
            background:
              "radial-gradient(ellipse at center, rgba(0,212,170,0.15), transparent 70%)",
          }}
        />

        <div className="relative z-10">
          <h2 className="font-display text-2xl sm:text-4xl font-bold text-slate-100 text-balance">
            Claim your page in 30 seconds
          </h2>
          <p className="mt-4 text-slate-400 max-w-md mx-auto">
            Enter your Roblox username and see your portfolio come to life
            instantly. No account needed.
          </p>
          <Link href="/preview" className="inline-block mt-8">
            <Button size="lg">Get started free</Button>
          </Link>
        </div>
      </motion.div>
    </section>
  );
}
