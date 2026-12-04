"use client";

import { AnimatePresence, motion } from "framer-motion";
import { LayoutDashboard, Menu, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { Logo } from "@/components/ui/Logo";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/#modes", label: "Game Modes" },
  { href: "/#library", label: "Library" },
  { href: "/#pricing", label: "Pricing" },
];

export function Navbar() {
  const { user } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 transition-all duration-200",
        scrolled ? "border-b border-slate-200/80 bg-white/85 shadow-[0_6px_24px_-18px_rgb(26_24_71/0.5)] backdrop-blur-lg" : "bg-transparent",
      )}
    >
      <nav className="mx-auto flex h-[76px] max-w-7xl items-center gap-6 px-5 sm:px-8" aria-label="Main">
        <Logo />
        <ul className="ml-6 hidden items-center gap-1 md:flex">
          {LINKS.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                className="rounded-xl px-4 py-2 font-display text-[16px] font-bold text-ink-soft transition hover:bg-slate-100 hover:text-ink focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-300"
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="ml-auto hidden items-center gap-2 md:flex">
          {user ? (
            <ButtonLink href="/dashboard" size="sm">
              <LayoutDashboard className="size-4" aria-hidden="true" /> Dashboard
            </ButtonLink>
          ) : (
            <>
              <ButtonLink href="/login" variant="ghost" size="sm">
                Log In
              </ButtonLink>
              <ButtonLink href="/signup" size="sm">
                Start Free
              </ButtonLink>
            </>
          )}
        </div>
        <button
          type="button"
          className="ml-auto grid size-11 place-items-center rounded-xl text-ink hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-300 md:hidden"
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          onClick={() => setMenuOpen((o) => !o)}
        >
          {menuOpen ? <X className="size-6" aria-hidden="true" /> : <Menu className="size-6" aria-hidden="true" />}
        </button>
      </nav>
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            id="mobile-menu"
            className="absolute inset-x-0 top-full overflow-hidden border-t border-slate-200 bg-white px-5 pb-6 pt-3 shadow-lift md:hidden"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
          >
            <ul className="flex flex-col">
              {LINKS.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    onClick={() => setMenuOpen(false)}
                    className="block rounded-xl px-3 py-3 font-display text-lg font-bold text-ink hover:bg-slate-100"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-3 grid gap-2">
              {user ? (
                <ButtonLink href="/dashboard">Dashboard</ButtonLink>
              ) : (
                <>
                  <ButtonLink href="/signup">Start Free</ButtonLink>
                  <ButtonLink href="/login" variant="secondary">
                    Log In
                  </ButtonLink>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
