"use client";

import { Lock } from "lucide-react";
import { TierBadge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useUpgrade } from "@/components/upgrade/UpgradeProvider";
import { hasPro } from "@/lib/access";
import { ACCENTS } from "@/lib/accents";
import type { GameMode, Plan } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ModeArt } from "./ModeArt";

export function ModeInfoModal({
  mode,
  onClose,
  userPlan,
  primaryHref = "/signup",
  onPrimary,
}: {
  mode: GameMode | null;
  onClose: () => void;
  /** Plan of the signed-in teacher, or null on public pages. */
  userPlan: Plan | null;
  /** Where the main button goes for modes the viewer can use. */
  primaryHref?: string;
  /** Or what it does, when it should stay on the page. */
  onPrimary?: () => void;
}) {
  const { openUpgrade } = useUpgrade();
  const locked = !!mode && mode.tier === "pro" && !hasPro(userPlan);

  return (
    <Modal open={!!mode} onClose={onClose} title={mode?.name ?? "Game mode"} size="lg">
      {mode && (
        <div className="flex flex-col gap-5">
          <div className={cn("rounded-2xl", ACCENTS[mode.accent].soft)}>
            <ModeArt mode={mode.id} className="h-44" />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <TierBadge tier={mode.tier} />
            <span className="text-sm font-semibold text-ink-soft">Best for: {mode.bestFor}</span>
          </div>
          <p className="text-lg text-ink-soft">{mode.description}</p>
          <ol className="flex flex-col gap-2.5">
            {mode.rules.map((rule, i) => (
              <li key={rule} className="flex items-start gap-3">
                <span className={cn("grid size-7 shrink-0 place-items-center rounded-lg font-display text-sm font-black text-white", ACCENTS[mode.accent].solid)}>
                  {i + 1}
                </span>
                <span className="pt-0.5 text-ink">{rule}</span>
              </li>
            ))}
          </ol>
          {locked ? (
            <Button
              size="lg"
              onClick={() => {
                onClose();
                openUpgrade(`${mode.name} is a Pro game mode.`);
              }}
            >
              <Lock className="size-5" aria-hidden="true" /> Unlock with Pro
            </Button>
          ) : onPrimary ? (
            <Button size="lg" onClick={onPrimary}>
              Play with one of my question sets
            </Button>
          ) : (
            <ButtonLink href={primaryHref} size="lg" onClick={onClose}>
              {userPlan ? "Go to my question sets" : "Create a free game"}
            </ButtonLink>
          )}
        </div>
      )}
    </Modal>
  );
}
