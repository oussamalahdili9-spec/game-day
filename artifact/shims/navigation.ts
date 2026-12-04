"use client";

import { useMemo } from "react";
import { useRouterContext } from "../router";

/** Stand-ins for next/navigation inside the single-file preview. */
export function useRouter() {
  const { navigate, back } = useRouterContext();
  return useMemo(
    () => ({
      push: (href: string) => navigate(href),
      replace: (href: string) => navigate(href, { replace: true }),
      back,
      refresh: () => undefined,
      prefetch: () => undefined,
    }),
    [navigate, back],
  );
}

export function useSearchParams(): URLSearchParams {
  const { loc } = useRouterContext();
  return useMemo(() => new URLSearchParams(loc.search), [loc.search]);
}

export function usePathname(): string {
  return useRouterContext().loc.path;
}
