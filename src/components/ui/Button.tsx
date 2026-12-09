"use client";

import { cn } from "@/lib/utils";
import { type ButtonHTMLAttributes, forwardRef } from "react";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "ghost";
  size?: "sm" | "md" | "lg";
}

const variants = {
  primary:
    "bg-accent text-accent-text font-medium hover:bg-accent-hover active:scale-[0.97] shadow-[0_8px_24px_-12px_var(--glow)]",
  ghost:
    "text-content-2 hover:text-content-1 bg-transparent",
};

const sizes = {
  sm: "h-9 px-4 text-sm rounded-full",
  md: "h-10 px-5 text-sm rounded-full tap-target",
  lg: "h-11 px-6 text-[15px] rounded-full tap-target",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center gap-2 transition-all duration-150 disabled:opacity-50 disabled:pointer-events-none",
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      >
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";
