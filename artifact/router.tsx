"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

/**
 * A tiny in-memory router used by the single-file preview in place of
 * Next.js routing. It understands the same hrefs the app already uses:
 * "/login", "/signup?plan=pro", "/#pricing", "/play/demo?mode=tug-of-war".
 */
export interface Loc {
  path: string;
  search: string;
  hash: string;
}

interface RouterValue {
  loc: Loc;
  navigate: (href: string, opts?: { replace?: boolean }) => void;
  back: () => void;
}

const RouterContext = createContext<RouterValue | null>(null);

export function parseHref(href: string, current?: Loc): Loc {
  const url = new URL(href, `https://app.local${current?.path ?? "/"}`);
  return { path: url.pathname, search: url.search, hash: url.hash.replace(/^#/, "") };
}

/** A plain #name for anchors, so long-press and copy never point at a missing page. */
export function displayHref(href: string): string {
  if (/^(mailto:|tel:|https?:)/.test(href)) return href;
  const { path, hash } = parseHref(href);
  if (hash) return `#${hash}`;
  const name = path.replace(/^\/+|\/+$/g, "").replace(/[^A-Za-z0-9]+/g, "-");
  return `#${name || "home"}`;
}

const ROUTE_NAMES: Record<string, string> = {
  login: "/login",
  signup: "/signup",
  dashboard: "/dashboard",
  "play-demo": "/play/demo",
};

function initialLoc(): Loc {
  if (typeof window === "undefined") return { path: "/", search: "", hash: "" };
  const name = window.location.hash.replace(/^#/, "");
  if (ROUTE_NAMES[name]) return { path: ROUTE_NAMES[name], search: "", hash: "" };
  return { path: "/", search: "", hash: "" };
}

function scrollToHash(hash: string) {
  if (!hash) {
    window.scrollTo({ top: 0 });
    return;
  }
  const el = document.getElementById(hash);
  if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
}

export function RouterProvider({ children }: { children: React.ReactNode }) {
  const [stack, setStack] = useState<Loc[]>(() => [initialLoc()]);
  const loc = stack[stack.length - 1];
  const [scrollTick, setScrollTick] = useState(0);

  const navigate = useCallback((href: string, opts?: { replace?: boolean }) => {
    setStack((s) => {
      const current = s[s.length - 1];
      const next = parseHref(href, current);
      if (next.path === current.path && next.search === current.search) {
        requestAnimationFrame(() => scrollToHash(next.hash));
        return s.map((l, i) => (i === s.length - 1 ? next : l));
      }
      return opts?.replace ? [...s.slice(0, -1), next] : [...s, next];
    });
    setScrollTick((t) => t + 1);
  }, []);

  const back = useCallback(() => setStack((s) => (s.length > 1 ? s.slice(0, -1) : s)), []);

  useEffect(() => {
    const id = window.setTimeout(() => scrollToHash(loc.hash), 60);
    return () => window.clearTimeout(id);
    // Scroll whenever the page or its section changes.
  }, [loc.path, loc.search, loc.hash, scrollTick]); // eslint-disable-line

  const value = useMemo(() => ({ loc, navigate, back }), [loc, navigate, back]);
  return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>;
}

export function useRouterContext(): RouterValue {
  const ctx = useContext(RouterContext);
  if (!ctx) throw new Error("Router missing");
  return ctx;
}
