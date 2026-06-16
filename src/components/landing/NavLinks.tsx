"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

interface NavHowItWorksProps {
  className?: string;
}

export function NavHowItWorks({ className }: NavHowItWorksProps) {
  const pathname = usePathname();
  const href = pathname === "/" ? "#how-it-works" : "/#how-it-works";

  return (
    <Link href={href} className={className}>
      How it works
    </Link>
  );
}

export function scrollToGetStarted() {
  const el = document.getElementById("get-started");
  if (el) {
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    const input = el.querySelector("input");
    if (input) {
      setTimeout(() => (input as HTMLInputElement).focus(), 400);
    }
  }
}
