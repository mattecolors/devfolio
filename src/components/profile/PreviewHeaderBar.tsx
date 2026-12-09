"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Eye, Share2, X } from "lucide-react";

interface PreviewHeaderBarProps {
  username: string;
  showClaimBanner: boolean;
  onShareCopied?: () => void;
  onShareError?: () => void;
}

async function copyPageUrl(): Promise<void> {
  const url = window.location.href;
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(url);
    return;
  }
  const textarea = document.createElement("textarea");
  textarea.value = url;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.left = "-9999px";
  document.body.appendChild(textarea);
  textarea.select();
  const ok = document.execCommand("copy");
  document.body.removeChild(textarea);
  if (!ok) throw new Error("Clipboard unavailable");
}

/** Floating notification pill shown on preview profiles (replaces the old top bar). */
export function PreviewHeaderBar({
  username,
  showClaimBanner,
  onShareCopied,
  onShareError,
}: PreviewHeaderBarProps) {
  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 600);
    return () => clearTimeout(t);
  }, []);

  const share = useCallback(async () => {
    try {
      await copyPageUrl();
      onShareCopied?.();
    } catch (err) {
      console.error("[PreviewPill] copy failed:", err);
      onShareError?.();
    }
  }, [onShareCopied, onShareError]);

  if (dismissed) return null;

  return (
    <div
      className={`fixed bottom-5 sm:bottom-7 left-1/2 z-50 w-[calc(100%-1.5rem)] sm:w-auto max-w-xl -translate-x-1/2 transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
        visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6 pointer-events-none"
      }`}
      role="status"
    >
      <div className="flex items-center gap-1 rounded-full glass border border-line pl-3 pr-1.5 py-1.5 shadow-[0_20px_60px_-20px_var(--glow),0_8px_24px_-12px_rgba(0,0,0,0.45)]">
        <span className="grid place-items-center w-7 h-7 rounded-full bg-[color-mix(in_srgb,var(--accent)_14%,transparent)] text-accent shrink-0">
          <Eye size={14} strokeWidth={2} />
        </span>

        <p className="min-w-0 flex-1 truncate px-2 text-[13px] text-content-2">
          {showClaimBanner ? (
            <>
              <span className="font-semibold text-content-1">@{username}</span>
              {" isn't claimed yet"}
            </>
          ) : (
            <>
              {"Previewing "}
              <span className="font-semibold text-content-1">@{username}</span>
            </>
          )}
        </p>

        {showClaimBanner && (
          <Link
            href="/claim"
            className="shrink-0 rounded-full bg-accent px-3.5 h-8 inline-flex items-center text-[12.5px] font-medium text-white transition hover:brightness-110 active:scale-[0.97]"
          >
            Claim it
          </Link>
        )}

        <button
          type="button"
          onClick={share}
          aria-label="Copy link"
          title="Copy link"
          className="shrink-0 grid place-items-center w-8 h-8 rounded-full text-content-2 hover:text-content-1 hover:bg-surface-subtle transition-colors"
        >
          <Share2 size={14} />
        </button>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss"
          className="shrink-0 grid place-items-center w-8 h-8 rounded-full text-content-3 hover:text-content-1 hover:bg-surface-subtle transition-colors"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
}
