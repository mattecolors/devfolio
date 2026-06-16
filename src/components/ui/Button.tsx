"use client";

import { motion, type HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/utils";
import { type MouseEvent } from "react";

interface ButtonProps extends HTMLMotionProps<"button"> {
  variant?: "primary" | "secondary" | "ghost" | "outline";
  size?: "sm" | "md" | "lg";
}

const variants = {
  primary:
    "bg-teal text-slate-950 font-semibold hover:bg-teal-400 active:bg-teal-600",
  secondary:
    "bg-slate-800 text-slate-100 hover:bg-slate-700 border border-white/[0.06]",
  ghost: "text-slate-300 hover:text-slate-100 hover:bg-white/[0.04]",
  outline:
    "border border-white/[0.12] text-slate-200 hover:border-teal/50 hover:text-teal",
};

const sizes = {
  sm: "h-9 px-4 text-sm rounded-lg",
  md: "h-11 px-6 text-sm rounded-xl tap-target",
  lg: "h-13 px-8 text-base rounded-xl tap-target",
};

export function Button({
  className,
  variant = "primary",
  size = "md",
  onClick,
  children,
  ...props
}: ButtonProps) {
  const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    e.currentTarget.style.setProperty("--ripple-x", `${x}%`);
    e.currentTarget.style.setProperty("--ripple-y", `${y}%`);
    onClick?.(e);
  };

  return (
    <motion.button
      whileTap={{ scale: 0.97 }}
      className={cn(
        "btn-ripple inline-flex items-center justify-center gap-2 transition-colors duration-200 disabled:opacity-50 disabled:pointer-events-none",
        variants[variant],
        sizes[size],
        className
      )}
      onClick={handleClick}
      {...props}
    >
      {children}
    </motion.button>
  );
}
