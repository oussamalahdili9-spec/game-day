import Link from "next/link";
import { LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "dark" | "success" | "danger";
type Size = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 rounded-xl font-display font-extrabold whitespace-nowrap transition-all duration-150 select-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-300 disabled:cursor-not-allowed disabled:opacity-60";

const variants: Record<Variant, string> = {
  primary:
    "bg-brand-600 text-white shadow-[0_4px_0_var(--color-brand-800)] hover:bg-brand-500 active:translate-y-[3px] active:shadow-[0_1px_0_var(--color-brand-800)]",
  secondary:
    "bg-white text-ink border-2 border-slate-200 shadow-[0_4px_0_var(--color-slate-200)] hover:border-brand-200 hover:text-brand-700 active:translate-y-[3px] active:shadow-[0_1px_0_var(--color-slate-200)]",
  ghost: "text-ink-soft hover:bg-slate-100 hover:text-ink",
  dark: "bg-ink text-white shadow-[0_4px_0_#0b0a26] hover:bg-[#25235e] active:translate-y-[3px] active:shadow-[0_1px_0_#0b0a26]",
  success:
    "bg-emerald-500 text-white shadow-[0_4px_0_var(--color-emerald-700)] hover:bg-emerald-400 active:translate-y-[3px] active:shadow-[0_1px_0_var(--color-emerald-700)]",
  danger:
    "bg-coral-500 text-white shadow-[0_4px_0_var(--color-coral-700)] hover:bg-coral-400 active:translate-y-[3px] active:shadow-[0_1px_0_var(--color-coral-700)]",
};

const sizes: Record<Size, string> = {
  sm: "h-10 px-4 text-sm",
  md: "h-12 px-5 text-base",
  lg: "h-14 px-7 text-lg",
};

interface CommonProps {
  variant?: Variant;
  size?: Size;
  className?: string;
  children: React.ReactNode;
}

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  className,
  children,
  disabled,
  type = "button",
  ...rest
}: CommonProps & { loading?: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type={type}
      className={cn(base, variants[variant], sizes[size], className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading && <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}

export function ButtonLink({
  href,
  variant = "primary",
  size = "md",
  className,
  children,
  ...rest
}: CommonProps & { href: string } & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href">) {
  return (
    <Link href={href} className={cn(base, variants[variant], sizes[size], className)} {...rest}>
      {children}
    </Link>
  );
}
