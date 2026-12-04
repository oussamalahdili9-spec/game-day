"use client";

import { motion } from "framer-motion";
import { Bomb, Castle, Coins, Gift, Shield, Star } from "lucide-react";
import type { ModeId } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Small animated picture of each game mode, used on cards and in modals. */
export function ModeArt({ mode, className }: { mode: ModeId; className?: string }) {
  return (
    <div className={cn("relative grid h-40 place-items-center overflow-hidden", className)} aria-hidden="true">
      {mode === "tile-grid" && <TileGridArt />}
      {mode === "tug-of-war" && <TugArt />}
      {mode === "mystery-box" && <MysteryArt />}
      {mode === "bomb-defusal" && <BombArt />}
      {mode === "castle-siege" && <CastleArt />}
      {mode === "connect-4" && <ConnectArt />}
    </div>
  );
}

function TileGridArt() {
  const tones = ["bg-brand-500", "bg-coral-500", "bg-emerald-500", "bg-amber-400", "bg-sky-500", "bg-brand-400", "bg-rose-500", "bg-emerald-400"];
  return (
    <div className="grid grid-cols-4 gap-2">
      {tones.map((t, i) =>
        i === 5 ? (
          <motion.div
            key={i}
            className="grid size-12 place-items-center rounded-xl bg-white shadow-card"
            animate={{ rotateY: [0, 180, 360] }}
            transition={{ duration: 3.2, repeat: Infinity, repeatDelay: 1.4 }}
          >
            <Star className="size-6 fill-amber-400 text-amber-500" />
          </motion.div>
        ) : (
          <div key={i} className={cn("grid size-12 place-items-center rounded-xl font-display text-lg font-black text-white", t)}>
            {i + 1}
          </div>
        ),
      )}
    </div>
  );
}

function TugArt() {
  return (
    <div className="relative h-24 w-64">
      <div className="absolute inset-y-2 left-1/2 w-1 -translate-x-1/2 rounded-full bg-ink/20" />
      <div className="absolute left-0 top-1/2 -translate-y-1/2 rounded-xl bg-brand-600 px-2.5 py-1.5 font-display text-sm font-black text-white">A</div>
      <div className="absolute right-0 top-1/2 -translate-y-1/2 rounded-xl bg-coral-500 px-2.5 py-1.5 font-display text-sm font-black text-white">B</div>
      <motion.div
        className="absolute left-9 right-9 top-1/2 h-2 -translate-y-1/2 rounded-full bg-[repeating-linear-gradient(60deg,#c08a4a_0_6px,#a46f34_6px_12px)]"
        animate={{ x: [-14, 18, -6, 10, -14] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
      >
        <span className="absolute left-1/2 top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-500 ring-4 ring-white" />
      </motion.div>
    </div>
  );
}

function MysteryArt() {
  return (
    <div className="flex items-end gap-6">
      <motion.div
        className="relative grid size-20 place-items-center rounded-2xl bg-amber-400 shadow-[0_5px_0_var(--color-amber-600)]"
        animate={{ y: [0, -10, 0], rotate: [0, -4, 4, 0] }}
        transition={{ duration: 1.8, repeat: Infinity, repeatDelay: 0.6 }}
      >
        <Gift className="size-10 text-ink" />
        <span className="absolute -right-3 -top-3 grid size-8 place-items-center rounded-full bg-ink font-display font-black text-white">?</span>
      </motion.div>
      <div className="flex flex-col gap-2">
        <span className="rounded-xl bg-emerald-500 px-3 py-1.5 font-display text-sm font-black text-white">Keep</span>
        <span className="rounded-xl bg-white px-3 py-1.5 font-display text-sm font-black text-ink ring-2 ring-ink/10">Give</span>
      </div>
    </div>
  );
}

function BombArt() {
  return (
    <div className="flex items-center gap-5">
      <motion.div animate={{ rotate: [-6, 6, -6] }} transition={{ duration: 0.5, repeat: Infinity }}>
        <Bomb className="size-20 text-ink" strokeWidth={1.6} />
      </motion.div>
      <motion.span
        className="rounded-2xl bg-ink px-4 py-2 font-display text-3xl font-black tabular-nums text-coral-400"
        animate={{ scale: [1, 1.08, 1] }}
        transition={{ duration: 1, repeat: Infinity }}
      >
        0:07
      </motion.span>
    </div>
  );
}

function CastleArt() {
  return (
    <div className="flex items-end gap-10">
      <div className="relative">
        <Shield className="absolute -left-4 -top-3 size-8 fill-sky-200 text-sky-600" />
        <Castle className="size-16 text-sky-700" strokeWidth={1.6} />
      </div>
      <motion.div animate={{ y: [0, -14, 0] }} transition={{ duration: 1.4, repeat: Infinity }}>
        <Coins className="size-9 text-amber-500" />
      </motion.div>
      <Castle className="size-16 text-coral-600" strokeWidth={1.6} />
    </div>
  );
}

function ConnectArt() {
  const filled: Record<string, string> = {
    "4-0": "bg-rose-500", "4-1": "bg-brand-500", "4-2": "bg-rose-500", "4-3": "bg-rose-500",
    "3-1": "bg-rose-500", "3-2": "bg-brand-500", "3-3": "bg-brand-500", "2-2": "bg-rose-500",
    "2-3": "bg-brand-500", "1-3": "bg-rose-500",
  };
  return (
    <div className="grid grid-cols-6 gap-1.5 rounded-2xl bg-sky-600 p-2.5">
      {Array.from({ length: 30 }, (_, k) => {
        const r = Math.floor(k / 6);
        const c = k % 6;
        const tone = filled[`${r}-${c}`];
        const last = r === 1 && c === 3;
        return last ? (
          <motion.span
            key={k}
            className="size-6 rounded-full bg-rose-500"
            animate={{ y: [-40, 0, 0], opacity: [0, 1, 1] }}
            transition={{ duration: 2.4, repeat: Infinity, times: [0, 0.25, 1] }}
          />
        ) : (
          <span key={k} className={cn("size-6 rounded-full", tone ?? "bg-sky-800/40")} />
        );
      })}
    </div>
  );
}
