import Link from "next/link";
import { BRAND_NAME } from "@/lib/config";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={cn("size-10", className)} aria-hidden="true">
      <rect width="40" height="40" rx="12" fill="var(--color-brand-600)" />
      <rect x="7" y="7" width="12" height="12" rx="3.5" fill="#fff" />
      <rect x="21" y="7" width="12" height="12" rx="3.5" fill="var(--color-amber-300)" />
      <rect x="7" y="21" width="12" height="12" rx="3.5" fill="var(--color-coral-400)" />
      <rect x="21" y="21" width="12" height="12" rx="3.5" fill="var(--color-emerald-400)" />
      <path d="M11 13l2 2 3.5-4" stroke="var(--color-brand-600)" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ href = "/", className, light = false }: { href?: string; className?: string; light?: boolean }) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-300",
        className,
      )}
    >
      <LogoMark />
      <span className={cn("font-display text-[22px] font-black tracking-tight", light ? "text-white" : "text-ink")}>
        {BRAND_NAME}
      </span>
    </Link>
  );
}
