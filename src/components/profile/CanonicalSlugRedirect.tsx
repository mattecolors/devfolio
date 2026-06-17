"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { profilePath } from "@/lib/profile-path";

interface CanonicalSlugRedirectProps {
  requested: string;
  canonical: string;
}

export function CanonicalSlugRedirect({
  requested,
  canonical,
}: CanonicalSlugRedirectProps) {
  const router = useRouter();

  useEffect(() => {
    if (requested.toLowerCase() !== canonical.toLowerCase()) {
      router.replace(profilePath(canonical));
    }
  }, [requested, canonical, router]);

  return null;
}
