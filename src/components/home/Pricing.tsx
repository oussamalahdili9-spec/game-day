"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, Crown, Minus } from "lucide-react";
import { useState } from "react";
import { BillingToggle } from "@/components/ui/BillingToggle";
import { Button, ButtonLink } from "@/components/ui/Button";
import { useUpgrade } from "@/components/upgrade/UpgradeProvider";
import { useAuth } from "@/lib/auth";
import { FREE_LAUNCH, PRICING, YEARLY_SAVING_PERCENT } from "@/lib/config";
import { COMPARISON, FREE_FEATURES, PRO_FEATURES } from "@/lib/plans";
import type { Billing } from "@/lib/types";
import { money } from "@/lib/utils";

function FeatureList({ items, tone }: { items: string[]; tone: "free" | "pro" }) {
  return (
    <ul className="flex flex-col gap-3">
      {items.map((f) => (
        <li key={f} className="flex items-start gap-3">
          <span
            className={
              tone === "pro"
                ? "mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-white/20 text-white"
                : "mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-700"
            }
          >
            <Check className="size-4" strokeWidth={3} aria-hidden="true" />
          </span>
          <span className={tone === "pro" ? "text-white" : "text-ink"}>{f}</span>
        </li>
      ))}
    </ul>
  );
}

function Cell({ value }: { value: string | boolean }) {
  if (value === true) return <Check className="mx-auto size-5 text-emerald-500" strokeWidth={3} aria-label="Included" />;
  if (value === false) return <Minus className="mx-auto size-5 text-slate-300" aria-label="Not included" />;
  return <span className="font-semibold text-ink">{value}</span>;
}

export function Pricing() {
  const { user } = useAuth();
  const { openUpgrade } = useUpgrade();
  const [billing, setBilling] = useState<Billing>("monthly");
  const yearly = billing === "yearly";
  const proPrice = yearly ? PRICING.proYearly : PRICING.proMonthly;
  const perMonth = PRICING.proYearly / 12;

  return (
    <section id="pricing" className="bg-white py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="mx-auto flex max-w-2xl flex-col items-center text-center">
          <p className="font-display text-sm font-black uppercase tracking-wider text-brand-600">Pricing</p>
          <h2 className="mt-2 text-4xl font-black tracking-tight text-ink sm:text-5xl">
            {FREE_LAUNCH ? "Everything is free during our launch" : "Free to start. Pro when you want more."}
          </h2>
          <p className="mt-4 text-lg text-ink-soft">
            {FREE_LAUNCH
              ? "Every teacher gets all Pro features right now, with no card needed."
              : "Cancel anytime. Your question sets stay yours either way."}
          </p>
          {!FREE_LAUNCH && <BillingToggle value={billing} onChange={setBilling} className="mt-8" />}
        </div>

        <div className="mx-auto mt-12 grid max-w-5xl gap-6 md:grid-cols-2">
          <div className="flex flex-col gap-6 rounded-3xl bg-slate-50 p-8 ring-1 ring-slate-200">
            <div>
              <h3 className="text-2xl font-black text-ink">Free</h3>
              <p className="mt-1 text-ink-soft">Everything you need to run great review games.</p>
            </div>
            <p className="flex items-end gap-2">
              <span className="font-display text-6xl font-black text-ink">{money(0, PRICING.currency)}</span>
              <span className="pb-2.5 font-semibold text-ink-soft">/month</span>
            </p>
            <FeatureList items={FREE_FEATURES} tone="free" />
            <ButtonLink href={user ? "/dashboard" : "/signup"} variant="secondary" size="lg" className="mt-auto w-full">
              Get Started Free
            </ButtonLink>
          </div>

          <div className="relative flex flex-col gap-6 overflow-hidden rounded-3xl bg-brand-600 p-8 text-white shadow-lift">
            <div className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-brand-500" aria-hidden="true" />
            <div className="pointer-events-none absolute -bottom-20 -left-10 size-48 rounded-full bg-brand-700" aria-hidden="true" />
            <div className="relative flex items-start justify-between gap-4">
              <div>
                <h3 className="flex items-center gap-2 text-2xl font-black">
                  <Crown className="size-6 text-amber-300" aria-hidden="true" /> Pro
                </h3>
                <p className="mt-1 text-brand-100">Every game mode, AI questions and room for the whole school year.</p>
              </div>
              <span className="shrink-0 rounded-full bg-amber-300 px-3 py-1 text-xs font-black text-ink">
                {FREE_LAUNCH ? "Launch offer" : "Most flexible"}
              </span>
            </div>
            {FREE_LAUNCH ? (
              <div className="relative min-h-[96px]">
                <p className="flex items-end gap-2">
                  <span className="font-display text-6xl font-black">Free</span>
                  <span className="pb-2.5 font-semibold text-brand-100">during launch</span>
                </p>
                <p className="mt-1 text-sm font-semibold text-brand-100">
                  After the launch: {money(PRICING.proMonthly, PRICING.currency)}/month or {money(PRICING.proYearly, PRICING.currency)}/year.
                </p>
              </div>
            ) : (
            <div className="relative min-h-[96px]">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={billing}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.18 }}
                >
                  <p className="flex items-end gap-2">
                    <span className="font-display text-6xl font-black">{money(proPrice, PRICING.currency)}</span>
                    <span className="pb-2.5 font-semibold text-brand-100">{yearly ? "/year" : "/month"}</span>
                  </p>
                  <p className="mt-1 text-sm font-semibold text-brand-100">
                    {yearly
                      ? `${money(Math.round(perMonth * 100) / 100, PRICING.currency)}/month billed yearly. You save ${YEARLY_SAVING_PERCENT}%.`
                      : `Or ${money(PRICING.proYearly, PRICING.currency)}/year and save ${YEARLY_SAVING_PERCENT}%.`}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>
            )}
            <div className="relative">
              <FeatureList items={PRO_FEATURES} tone="pro" />
            </div>
            {FREE_LAUNCH ? (
              <ButtonLink href={user ? "/dashboard" : "/signup?plan=pro"} variant="secondary" size="lg" className="relative mt-auto w-full border-white">
                <Crown className="size-5" aria-hidden="true" /> Get Pro free
              </ButtonLink>
            ) : user ? (
              <Button
                variant="secondary"
                size="lg"
                className="relative mt-auto w-full border-white"
                onClick={() => openUpgrade(user.plan === "pro" ? "You're already on Pro. Thanks for your support!" : undefined)}
              >
                <Crown className="size-5" aria-hidden="true" /> Upgrade to Pro
              </Button>
            ) : (
              <ButtonLink href={`/signup?plan=pro&billing=${billing}`} variant="secondary" size="lg" className="relative mt-auto w-full border-white">
                <Crown className="size-5" aria-hidden="true" /> Upgrade to Pro
              </ButtonLink>
            )}
          </div>
        </div>

        <div className="mx-auto mt-14 max-w-5xl overflow-x-auto rounded-3xl ring-1 ring-slate-200">
          <table className="w-full min-w-[560px] border-collapse text-left">
            <caption className="sr-only">Compare Free and Pro</caption>
            <thead>
              <tr className="bg-slate-50">
                <th scope="col" className="px-6 py-4 font-display text-lg font-black text-ink">Compare plans</th>
                <th scope="col" className="w-40 px-6 py-4 text-center font-display font-black text-ink">Free</th>
                <th scope="col" className="w-40 px-6 py-4 text-center font-display font-black text-brand-700">
                  {FREE_LAUNCH ? "Pro (free now)" : "Pro"}
                </th>
              </tr>
            </thead>
            <tbody>
              {COMPARISON.map(([feature, free, pro]) => (
                <tr key={feature} className="border-t border-slate-100">
                  <th scope="row" className="px-6 py-3.5 font-medium text-ink">{feature}</th>
                  <td className="px-6 py-3.5 text-center"><Cell value={free} /></td>
                  <td className="px-6 py-3.5 text-center"><Cell value={pro} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
