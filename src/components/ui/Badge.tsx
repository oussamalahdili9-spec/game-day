import { Crown, Sparkles } from "lucide-react";
import { FREE_LAUNCH } from "@/lib/config";
import type { Plan } from "@/lib/types";
import { cn } from "@/lib/utils";

export function TierBadge({ tier, className }: { tier: Plan; className?: string }) {
  return tier === "pro" ? (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-brand-600 to-brand-500 px-2.5 py-1 text-xs font-extrabold text-white",
        className,
      )}
    >
      <Crown className="size-3.5" aria-hidden="true" />
      {FREE_LAUNCH ? "Pro · free now" : "Pro"}
    </span>
  ) : (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-extrabold text-emerald-700 ring-1 ring-emerald-200",
        className,
      )}
    >
      Free
    </span>
  );
}

export function PlanBadge({ plan, className, inverted = false }: { plan: Plan; className?: string; inverted?: boolean }) {
  return plan === "pro" ? (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-extrabold",
        inverted ? "bg-white text-brand-700" : "bg-brand-600 text-white shadow-[0_3px_0_var(--color-brand-800)]",
        className,
      )}
    >
      <Crown className="size-4" aria-hidden="true" />
      Pro plan
    </span>
  ) : (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-sm font-extrabold text-ink ring-2 ring-slate-200",
        className,
      )}
    >
      <Sparkles className="size-4 text-emerald-500" aria-hidden="true" />
      Free plan
    </span>
  );
}
