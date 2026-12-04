"use client";

import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { ModeArt } from "@/components/game/ModeArt";
import { ModeInfoModal } from "@/components/game/ModeInfoModal";
import { TierBadge } from "@/components/ui/Badge";
import { ACCENTS } from "@/lib/accents";
import { useAuth } from "@/lib/auth";
import { GAME_MODES } from "@/lib/modes";
import type { GameMode, Plan } from "@/lib/types";
import { cn } from "@/lib/utils";

type Filter = "all" | Plan;

export function GameModes() {
  const { user } = useAuth();
  const [filter, setFilter] = useState<Filter>("all");
  const [selected, setSelected] = useState<GameMode | null>(null);
  const shown = GAME_MODES.filter((m) => filter === "all" || m.tier === filter);

  return (
    <section id="modes" className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
      <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
        <div className="max-w-2xl">
          <p className="font-display text-sm font-black uppercase tracking-wider text-brand-600">Game modes</p>
          <h2 className="mt-2 text-4xl font-black tracking-tight text-ink sm:text-5xl">Six ways to play the same questions</h2>
          <p className="mt-4 text-lg text-ink-soft">
            Make one question set, then switch games whenever the class needs fresh energy. Every mode runs on a single
            shared screen with teams.
          </p>
        </div>
        <div role="tablist" aria-label="Filter game modes" className="inline-flex rounded-2xl bg-slate-100 p-1.5">
          {(["all", "free", "pro"] as Filter[]).map((f) => (
            <button
              key={f}
              role="tab"
              type="button"
              aria-selected={filter === f}
              onClick={() => setFilter(f)}
              className={cn(
                "relative h-11 rounded-xl px-5 font-display font-extrabold capitalize transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-300",
                filter === f ? "text-ink" : "text-ink-soft hover:text-ink",
              )}
            >
              {filter === f && (
                <motion.span layoutId="mode-filter" className="absolute inset-0 rounded-xl bg-white shadow-card" />
              )}
              <span className="relative">{f === "all" ? "All modes" : f === "free" ? "Free" : "Pro"}</span>
            </button>
          ))}
        </div>
      </div>

      <motion.div layout className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((mode) => {
          const a = ACCENTS[mode.accent];
          const Icon = mode.icon;
          return (
            <motion.button
              layout
              key={mode.id}
              type="button"
              onClick={() => setSelected(mode)}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              whileHover={{ y: -6 }}
              className="group flex flex-col overflow-hidden rounded-3xl bg-white text-left shadow-card ring-1 ring-slate-200/70 transition-shadow hover:shadow-lift focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-300"
            >
              <div className={cn("relative", a.soft)}>
                <ModeArt mode={mode.id} />
                <TierBadge tier={mode.tier} className="absolute right-4 top-4" />
              </div>
              <div className="flex flex-1 flex-col gap-2 p-6">
                <div className="flex items-center gap-2.5">
                  <span className={cn("grid size-9 place-items-center rounded-xl text-white", a.solid)}>
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <h3 className="text-xl font-black text-ink">{mode.name}</h3>
                </div>
                <p className="text-[15px] leading-relaxed text-ink-soft">{mode.tagline}</p>
                <span className="mt-auto inline-flex items-center gap-1.5 pt-3 font-display font-extrabold text-brand-600">
                  How to play
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </span>
              </div>
            </motion.button>
          );
        })}
      </motion.div>

      <ModeInfoModal
        mode={selected}
        onClose={() => setSelected(null)}
        userPlan={user?.plan ?? null}
        primaryHref={user ? "/dashboard" : "/signup"}
      />
    </section>
  );
}
