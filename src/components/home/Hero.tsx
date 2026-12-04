"use client";

import { motion } from "framer-motion";
import { CheckCircle2, MousePointerClick, Play, Sparkles, Zap } from "lucide-react";
import { TileGridGame } from "@/components/game/TileGridGame";
import { ButtonLink } from "@/components/ui/Button";
import { FREE_LAUNCH } from "@/lib/config";
import { SAMPLE_SETS } from "@/lib/sample-sets";

const demoSet = SAMPLE_SETS[0];

export function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(var(--color-slate-200)_1.2px,transparent_1.2px)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom,black_40%,transparent)]"
        aria-hidden="true"
      />
      <div className="pointer-events-none absolute -right-40 -top-40 -z-10 size-[520px] rounded-full bg-brand-100 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -left-32 top-96 -z-10 size-[360px] rounded-full bg-amber-100 blur-3xl" aria-hidden="true" />

      <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 pb-20 pt-10 sm:px-8 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)] lg:pb-28 lg:pt-14">
        <div className="flex flex-col items-start">
          <motion.span
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-sm font-bold text-brand-700 shadow-card ring-1 ring-brand-100"
          >
            <Sparkles className="size-4" aria-hidden="true" />
            {FREE_LAUNCH ? "Launch offer: every Pro feature is free right now" : "New for Pro: AI Question Generator"}
          </motion.span>

          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="mt-6 text-[40px] font-black leading-[1.04] tracking-tight text-ink sm:text-[52px] xl:text-[58px]"
          >
            One Question Set.
            <br />
            <span className="text-brand-600">Endless Classroom Games.</span>
            <br />
            Zero Student Devices.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12 }}
            className="mt-6 max-w-xl text-lg leading-relaxed text-ink-soft sm:text-xl"
          >
            Type, paste or AI-generate your questions once. Then play them as a tile grid, a tug of war, a mystery box and
            more, all on your classroom projector.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18 }}
            className="mt-8 flex flex-wrap gap-3"
          >
            <ButtonLink href="/signup" size="lg">
              <Zap className="size-5" aria-hidden="true" /> Create a Free Game
            </ButtonLink>
            <ButtonLink href="/play/demo" size="lg" variant="secondary">
              <Play className="size-5 fill-current" aria-hidden="true" /> Try Live Demo
            </ButtonLink>
          </motion.div>

          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[15px] font-semibold text-ink-soft">
            {["No student phones or logins", "Works on any projector or smartboard", "Free plan, no card needed"].map((t) => (
              <li key={t} className="flex items-center gap-2">
                <CheckCircle2 className="size-5 text-emerald-500" aria-hidden="true" />
                {t}
              </li>
            ))}
          </ul>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 30, rotate: 1.5 }}
          animate={{ opacity: 1, y: 0, rotate: 0 }}
          transition={{ type: "spring", stiffness: 120, damping: 18, delay: 0.1 }}
          className="relative"
        >
          <div className="rounded-[30px] bg-ink p-2.5 shadow-lift">
            <div className="rounded-[22px] bg-slate-50 p-4 sm:p-5">
              <div className="mb-4 flex flex-wrap items-center gap-2">
                <span className="flex gap-1.5" aria-hidden="true">
                  <span className="size-3 rounded-full bg-coral-400" />
                  <span className="size-3 rounded-full bg-amber-300" />
                  <span className="size-3 rounded-full bg-emerald-400" />
                </span>
                <span className="ml-2 font-display text-sm font-extrabold text-ink">Classic Tile Grid</span>
                <span className="text-sm text-ink-soft">{demoSet.title}</span>
                <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-coral-50 px-2.5 py-1 text-xs font-extrabold text-coral-700">
                  <span className="size-2 animate-pulse rounded-full bg-coral-500" aria-hidden="true" /> Live
                </span>
              </div>
              <TileGridGame questions={demoSet.questions} teamNames={["Rockets", "Comets"]} seed="hero" maxTiles={12} compact />
            </div>
          </div>
          <div className="mx-auto h-4 w-40 rounded-b-2xl bg-ink/90" aria-hidden="true" />

          <motion.div
            className="absolute -bottom-3 -left-8 hidden rounded-2xl bg-white px-4 py-3 shadow-lift ring-1 ring-slate-100 sm:block"
            animate={{ y: [0, -8, 0] }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
            aria-hidden="true"
          >
            <p className="font-display text-sm font-black text-emerald-600">+20 points!</p>
            <p className="text-xs font-semibold text-ink-soft">Rockets got it right</p>
          </motion.div>
          <motion.div
            className="absolute -top-5 right-6 hidden items-center gap-2 rounded-2xl bg-white px-4 py-3 shadow-lift ring-1 ring-slate-100 sm:flex"
            animate={{ y: [0, 8, 0] }}
            transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut", delay: 0.6 }}
            aria-hidden="true"
          >
            <MousePointerClick className="size-5 text-brand-600" />
            <p className="text-sm font-bold text-ink">Click a tile to try it</p>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
