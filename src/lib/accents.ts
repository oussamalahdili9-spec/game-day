import type { Accent } from "./types";

/** Full class names so Tailwind can see them at build time. */
export const ACCENTS: Record<
  Accent,
  { solid: string; soft: string; text: string; border: string; ring: string; hex: string }
> = {
  brand: {
    solid: "bg-brand-600",
    soft: "bg-brand-50",
    text: "text-brand-700",
    border: "border-brand-200",
    ring: "ring-brand-300",
    hex: "#5b3ff5",
  },
  emerald: {
    solid: "bg-emerald-500",
    soft: "bg-emerald-50",
    text: "text-emerald-700",
    border: "border-emerald-200",
    ring: "ring-emerald-300",
    hex: "#10b981",
  },
  amber: {
    solid: "bg-amber-400",
    soft: "bg-amber-50",
    text: "text-amber-700",
    border: "border-amber-200",
    ring: "ring-amber-300",
    hex: "#fbbf24",
  },
  coral: {
    solid: "bg-coral-500",
    soft: "bg-coral-50",
    text: "text-coral-700",
    border: "border-coral-100",
    ring: "ring-coral-400",
    hex: "#ff6b5b",
  },
  sky: {
    solid: "bg-sky-500",
    soft: "bg-sky-50",
    text: "text-sky-700",
    border: "border-sky-200",
    ring: "ring-sky-300",
    hex: "#0ea5e9",
  },
  rose: {
    solid: "bg-rose-500",
    soft: "bg-rose-50",
    text: "text-rose-700",
    border: "border-rose-200",
    ring: "ring-rose-300",
    hex: "#f43f5e",
  },
};

export const ACCENT_LIST: Accent[] = ["brand", "emerald", "amber", "coral", "sky", "rose"];

/** Team colours used on game boards, in play order. */
export const TEAM_COLORS = [
  { name: "Violet", bg: "bg-brand-600", text: "text-white", hex: "#5b3ff5" },
  { name: "Coral", bg: "bg-coral-500", text: "text-white", hex: "#ff6b5b" },
  { name: "Emerald", bg: "bg-emerald-500", text: "text-white", hex: "#10b981" },
  { name: "Amber", bg: "bg-amber-400", text: "text-ink", hex: "#fbbf24" },
  { name: "Sky", bg: "bg-sky-500", text: "text-white", hex: "#0ea5e9" },
  { name: "Rose", bg: "bg-rose-500", text: "text-white", hex: "#f43f5e" },
  { name: "Slate", bg: "bg-slate-700", text: "text-white", hex: "#334155" },
  { name: "Lime", bg: "bg-lime-400", text: "text-ink", hex: "#a3e635" },
];
