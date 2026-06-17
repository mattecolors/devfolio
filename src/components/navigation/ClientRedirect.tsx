"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

interface ClientRedirectProps {
  href: string;
  message?: string;
}

export function ClientRedirect({ href, message }: ClientRedirectProps) {
  const router = useRouter();

  useEffect(() => {
    router.replace(href);
  }, [href, router]);

  if (!message) return null;

  return <p className="text-sm text-content-3">{message}</p>;
}
