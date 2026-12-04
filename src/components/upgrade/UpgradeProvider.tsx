"use client";

import { motion } from "framer-motion";
import { Check, Crown, PartyPopper } from "lucide-react";
import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { BillingToggle } from "@/components/ui/BillingToggle";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useAuth } from "@/lib/auth";
import { FREE_LAUNCH, PRICING } from "@/lib/config";
import { PRO_FEATURES } from "@/lib/plans";
import type { Billing } from "@/lib/types";
import { money } from "@/lib/utils";

interface UpgradeContextValue {
  openUpgrade: (reason?: string) => void;
}

const UpgradeContext = createContext<UpgradeContextValue | null>(null);

export function UpgradeProvider({ children }: { children: React.ReactNode }) {
  const { user, upgrade } = useAuth();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<string | undefined>();
  const [billing, setBilling] = useState<Billing>("yearly");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const openUpgrade = useCallback((why?: string) => {
    setReason(why);
    setDone(false);
    setOpen(true);
  }, []);

  const close = useCallback(() => setOpen(false), []);

  const confirm = async () => {
    setBusy(true);
    await upgrade();
    setBusy(false);
    setDone(true);
  };

  const price = billing === "yearly" ? PRICING.proYearly : PRICING.proMonthly;
  const value = useMemo(() => ({ openUpgrade }), [openUpgrade]);

  return (
    <UpgradeContext.Provider value={value}>
      {children}
      <Modal open={open} onClose={close} title={FREE_LAUNCH ? "Pro is free right now" : done ? "You're on Pro" : "Upgrade to Pro"} size="md">
        {FREE_LAUNCH ? (
          <div className="flex flex-col gap-4">
            <p className="text-lg text-ink-soft">
              During our launch every teacher gets all Pro features for free. Everything is already unlocked, so just keep playing.
            </p>
            <Button size="lg" onClick={close} data-autofocus className="w-full">
              Start playing
            </Button>
          </div>
        ) : done ? (
          <div className="flex flex-col items-center gap-4 py-4 text-center">
            <motion.div
              initial={{ scale: 0.4, rotate: -20 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 14 }}
              className="grid size-20 place-items-center rounded-3xl bg-brand-600 text-white shadow-[0_6px_0_var(--color-brand-800)]"
            >
              <PartyPopper className="size-10" aria-hidden="true" />
            </motion.div>
            <p className="max-w-sm text-lg text-ink-soft">
              Every game mode, unlimited question sets and the AI Question Generator are now unlocked.
            </p>
            <Button size="lg" onClick={close} data-autofocus className="w-full">
              Start playing
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            {reason && (
              <p className="rounded-2xl bg-brand-50 px-4 py-3 font-semibold text-brand-800 ring-1 ring-brand-100">{reason}</p>
            )}
            <BillingToggle value={billing} onChange={setBilling} className="self-start" />
            <div className="flex items-end gap-2">
              <span className="font-display text-5xl font-black text-ink">{money(price, PRICING.currency)}</span>
              <span className="pb-2 text-ink-soft">{billing === "yearly" ? "per year" : "per month"}</span>
            </div>
            <ul className="grid gap-2.5 sm:grid-cols-2">
              {PRO_FEATURES.map((f) => (
                <li key={f} className="flex items-start gap-2 text-[15px] text-ink">
                  <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-brand-100 text-brand-700">
                    <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />
                  </span>
                  {f}
                </li>
              ))}
            </ul>
            {user ? (
              <Button size="lg" onClick={confirm} loading={busy} data-autofocus className="w-full">
                <Crown className="size-5" aria-hidden="true" />
                Upgrade to Pro
              </Button>
            ) : (
              <ButtonLink href={`/signup?plan=pro&billing=${billing}`} size="lg" className="w-full" onClick={close}>
                <Crown className="size-5" aria-hidden="true" />
                Create account and upgrade
              </ButtonLink>
            )}
            <p className="text-center text-sm text-ink-soft">
              Demo checkout: no payment is taken in this starter build.
            </p>
          </div>
        )}
      </Modal>
    </UpgradeContext.Provider>
  );
}

export function useUpgrade(): UpgradeContextValue {
  const ctx = useContext(UpgradeContext);
  if (!ctx) throw new Error("useUpgrade must be used inside <UpgradeProvider>");
  return ctx;
}
