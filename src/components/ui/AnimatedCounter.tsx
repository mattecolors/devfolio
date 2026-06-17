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
  /** Re-animate when value changes (for live sync updates) */
  live?: boolean;
}

export function AnimatedCounter({
  value,
  duration = 1.5,
  className,
  formatter,
  loading = false,
  flash = false,
  live = false,
}: AnimatedCounterProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: !live, margin: "-50px" });
  const [display, setDisplay] = useState(0);
  const prevValue = useRef(0);

  useEffect(() => {
    if (!isInView || loading) return;

    const start = live ? prevValue.current : 0;
    const startTime = performance.now();
    const animDuration = live ? Math.min(duration, 0.8) : duration;

    const animate = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / (animDuration * 1000), 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(start + (value - start) * eased);
      setDisplay(current);

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        prevValue.current = value;
      }
    };

    requestAnimationFrame(animate);
  }, [isInView, value, duration, loading, live]);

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
      key={live ? value : undefined}
    >
      {formatted}
    </motion.span>
  );
}
