"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { cn } from "@/lib/utils";

interface AnimatedCounterProps {
  value: number;
  duration?: number;
  className?: string;
  formatter?: (n: number) => string;
  loading?: boolean;
  flash?: boolean;
}

export function AnimatedCounter({
  value,
  duration = 1.5,
  className,
  formatter,
  loading = false,
  flash = false,
}: AnimatedCounterProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, margin: "-50px" });
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!isInView || loading) return;

    let start = 0;
    const startTime = performance.now();

    const animate = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / (duration * 1000), 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(start + (value - start) * eased);
      setDisplay(current);

      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    };

    requestAnimationFrame(animate);
  }, [isInView, value, duration, loading]);

  if (loading) {
    return (
      <span
        ref={ref}
        className={cn("inline-block h-9 w-28 skeleton rounded-md", className)}
      />
    );
  }

  const formatted = formatter ? formatter(display) : display.toLocaleString();

  return (
    <motion.span
      ref={ref}
      className={cn(
        "font-mono tabular-nums transition-colors duration-500",
        flash && "text-accent",
        className
      )}
      initial={{ opacity: 0 }}
      animate={isInView ? { opacity: 1 } : {}}
      transition={{ duration: 0.3 }}
    >
      {formatted}
    </motion.span>
  );
}
