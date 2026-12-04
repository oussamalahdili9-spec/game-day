"use client";

import { motion } from "framer-motion";
import { YEARLY_SAVING_PERCENT } from "@/lib/config";
import type { Billing } from "@/lib/types";
import { cn } from "@/lib/utils";

export function BillingToggle({
  value,
  onChange,
  className,
}: {
  value: Billing;
  onChange: (b: Billing) => void;
  className?: string;
}) {
  const options: Array<{ id: Billing; label: string }> = [
    { id: "monthly", label: "Monthly" },
    { id: "yearly", label: "Yearly" },
  ];
  return (
    <div role="radiogroup" aria-label="Billing period" className={cn("inline-flex rounded-2xl bg-slate-100 p-1.5", className)}>
      {options.map((o) => {
        const active = value === o.id;
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.id)}
            className={cn(
              "relative flex h-11 items-center gap-2 rounded-xl px-5 font-display text-[15px] font-extrabold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-300",
              active ? "text-ink" : "text-ink-soft hover:text-ink",
            )}
          >
            {active && (
              <motion.span
                layoutId="billing-pill"
                className="absolute inset-0 rounded-xl bg-white shadow-card"
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
              />
            )}
            <span className="relative">{o.label}</span>
            {o.id === "yearly" && (
              <span className="relative rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-extrabold text-emerald-700">
                Save {YEARLY_SAVING_PERCENT}%
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
