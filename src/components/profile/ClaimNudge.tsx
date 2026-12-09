"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { X } from "lucide-react";

const DISMISS_KEY = "devfolio-claim-nudge-dismissed";

function isDismissed(): boolean {
  if (typeof window === "undefined") return true;
  return !!sessionStorage.getItem(DISMISS_KEY);
}

export function ClaimNudge() {
  const { status } = useSession();
  const [dismissed, setDismissed] = useState(isDismissed);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (dismissed || status === "authenticated") return;
    const timer = setTimeout(() => setVisible(true), 5000);
    return () => clearTimeout(timer);
  }, [dismissed, status]);

  const handleDismiss = () => {
    sessionStorage.setItem(DISMISS_KEY, "1");
    setDismissed(true);
    setVisible(false);
  };

  if (dismissed || !visible || status === "authenticated") return null;

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 pointer-events-none px-4 w-full max-w-md">
      <div className="pointer-events-auto flex items-center gap-2 pl-4 pr-2 py-2.5 rounded-full glass border border-line shadow-[0_18px_50px_-18px_var(--glow)] text-[13px] text-content-2 df-rise">
        <Link
          href="/claim"
          className="flex-1 hover:text-content-1 transition-colors"
        >
          Like what you see? <span className="text-content-1 font-medium">Claim your free DevFolio →</span>
        </Link>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss"
          className="p-1.5 rounded-full text-content-3 hover:text-content-1 hover:bg-surface-subtle transition-colors shrink-0"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
}
