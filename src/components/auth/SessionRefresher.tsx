"use client";

import { useEffect, useRef } from "react";
import { useSession } from "next-auth/react";

/** Refreshes the JWT once per page load so role/permission changes apply without re-login. */
export function SessionRefresher() {
  const { status, update } = useSession();
  const refreshed = useRef(false);

  useEffect(() => {
    if (status !== "authenticated" || refreshed.current) return;
    refreshed.current = true;
    void update();
  }, [status, update]);

  return null;
}
