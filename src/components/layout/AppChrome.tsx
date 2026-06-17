"use client";

import { usePathname } from "next/navigation";
import { Navbar } from "@/components/landing/Navbar";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";

export function AppChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <>
      <Navbar />
      <div className="min-h-screen pt-14">
        <ErrorBoundary key={pathname} resetKey={pathname}>
          {children}
        </ErrorBoundary>
      </div>
    </>
  );
}
