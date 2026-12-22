"use client";

import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { resolvePostLoginRedirectTarget } from "@/utils/security/safeRedirect";

/**
 * Sends an authenticated user back to a validated internal callback URL after
 * they sign in from a protected route. Unsafe external targets are ignored.
 */
export function usePostLoginRedirect(): void {
  const { isAuthenticated, isLoading } = useAuth();

  useEffect(() => {
    if (isLoading || !isAuthenticated || typeof window === "undefined") return;

    const currentPath = `${window.location.pathname}${window.location.search}`;
    const target = resolvePostLoginRedirectTarget(window.location.search, currentPath);
    if (target) {
      window.location.replace(target);
    }
  }, [isAuthenticated, isLoading]);
}
