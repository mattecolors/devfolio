"use client";

import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";

export function ScrollToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 400);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      className="fixed bottom-6 right-6 z-40 w-10 h-10 rounded-lg bg-surface-raised border border-line text-content-2 hover:text-content-1 hover:border-content-3 transition-colors duration-150 flex items-center justify-center shadow-card"
      aria-label="Scroll to top"
    >
      <ArrowUp size={18} strokeWidth={1.75} />
    </button>
  );
}
