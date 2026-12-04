"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Eye, RotateCcw, Trophy } from "lucide-react";
import { useCallback, useState } from "react";
import { MediaView } from "@/components/media/MediaView";
import { Button } from "@/components/ui/Button";
import { TEAM_COLORS } from "@/lib/accents";
import type { PlayableQuestion, QuestionMedia } from "@/lib/types";
import { cn, shuffle } from "@/lib/utils";

export interface GameProps {
  questions: PlayableQuestion[];
  teamNames: string[];
  /** Start a fresh game with the same settings. */
  onRestart: () => void;
  /** Leave the game and go back to the setup screen. */
  onExit: () => void;
}

export const teamColor = (i: number) => TEAM_COLORS[i % TEAM_COLORS.length];

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/** Shuffled question deck that reshuffles when it runs out. Games render only in the browser. */
export function useDeck(count: number) {
  const [order, setOrder] = useState<number[]>(() => shuffle(range(count)));
  const [pos, setPos] = useState(0);
  const [asked, setAsked] = useState(1);
  const next = useCallback(() => {
    setAsked((a) => a + 1);
    if (pos + 1 >= order.length) {
      setOrder(shuffle(range(count)));
      setPos(0);
    } else setPos(pos + 1);
  }, [pos, order.length, count]);
  return { index: order[pos] ?? 0, next, asked, key: `${asked}` };
}

/** Shown instead of an empty prompt when a question is just a picture. */
export const PICTURE_PROMPT = "Look at the picture!";

/** The big question card with a Show answer button and game-specific actions. */
export function QuestionPanel({
  prompt,
  answer,
  media,
  label,
  labelIndex,
  actions,
  className,
}: {
  prompt: string;
  answer: string;
  media?: QuestionMedia;
  label: string;
  labelIndex: number;
  actions: React.ReactNode;
  className?: string;
}) {
  const [revealed, setRevealed] = useState(false);
  const c = teamColor(labelIndex);
  const text = prompt.trim() || (media ? PICTURE_PROMPT : "");
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn("rounded-3xl bg-white p-6 shadow-card ring-1 ring-slate-200 sm:p-8", className)}
    >
      <span className={cn("inline-block rounded-full px-3 py-1 text-sm font-extrabold", c.bg, c.text)}>{label}</span>
      <p className={cn("mt-3 font-display font-black leading-tight text-ink", media ? "text-2xl sm:text-3xl" : "text-3xl sm:text-4xl")}>{text}</p>
      {media && <MediaView media={media} zoomable className="mt-4 h-[min(46vh,520px)] min-h-48 w-full p-3" />}
      <AnimatePresence>
        {revealed && (
          <motion.p
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-4 rounded-2xl bg-emerald-50 px-4 py-3 text-xl font-bold text-emerald-800"
          >
            Answer: {answer}
          </motion.p>
        )}
      </AnimatePresence>
      <div className="mt-6 flex flex-wrap gap-2.5">
        {!revealed && (
          <Button variant="secondary" onClick={() => setRevealed(true)}>
            <Eye className="size-4" aria-hidden="true" /> Show answer
          </Button>
        )}
        {actions}
      </div>
    </motion.div>
  );
}

/** Row of team chips with scores. */
export function TeamStrip({
  teamNames,
  active,
  values,
  out = [],
}: {
  teamNames: string[];
  active: number | null;
  values: React.ReactNode[];
  out?: boolean[];
}) {
  return (
    <div className="flex flex-wrap gap-2.5" role="list" aria-label="Teams">
      {teamNames.map((name, i) => (
        <div
          key={name + i}
          role="listitem"
          className={cn(
            "flex items-center gap-2.5 rounded-2xl bg-white py-1.5 pl-1.5 pr-4 ring-2 transition",
            i === active ? "shadow-card ring-ink" : "ring-slate-200",
            out[i] && "opacity-40",
          )}
        >
          <span className={cn("grid size-10 place-items-center rounded-xl font-display font-black", teamColor(i).bg, teamColor(i).text)}>
            {i + 1}
          </span>
          <span className="font-display font-extrabold text-ink">{name}</span>
          <span className="font-display text-xl font-black tabular-nums text-ink">{values[i]}</span>
          {i === active && <span className="rounded-full bg-ink px-2 py-0.5 text-xs font-bold text-white">Your turn</span>}
        </div>
      ))}
    </div>
  );
}

/** End-of-game screen with the podium. */
export function GameOver({
  open,
  title,
  ranking,
  onAgain,
  onExit,
}: {
  open: boolean;
  title: string;
  ranking: Array<{ name: string; index: number; detail: string }>;
  onAgain: () => void;
  onExit?: () => void;
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-40 grid place-items-center bg-ink/60 p-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          <motion.div
            className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-lift"
            initial={{ scale: 0.8, y: 30 }}
            animate={{ scale: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 18 }}
          >
            <motion.div
              className="mx-auto mb-4 grid size-20 place-items-center rounded-3xl bg-amber-400 text-ink shadow-[0_6px_0_var(--color-amber-600)]"
              animate={{ rotate: [0, -10, 10, 0] }}
              transition={{ duration: 0.8, repeat: 2 }}
            >
              <Trophy className="size-10" aria-hidden="true" />
            </motion.div>
            <p className="font-display text-3xl font-black text-ink">{title}</p>
            <ol className="mt-5 flex flex-col gap-2 text-left">
              {ranking.map((r, place) => (
                <li key={r.index} className="flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-2.5">
                  <span className="w-5 font-display font-black text-ink-soft">{place + 1}</span>
                  <span className={cn("size-3 rounded-full", teamColor(r.index).bg)} aria-hidden="true" />
                  <span className="flex-1 font-bold text-ink">{r.name}</span>
                  <span className="font-display font-black tabular-nums">{r.detail}</span>
                </li>
              ))}
            </ol>
            <div className="mt-6 flex flex-wrap justify-center gap-2.5">
              <Button onClick={onAgain} data-autofocus>
                <RotateCcw className="size-4" aria-hidden="true" /> Play again
              </Button>
              {onExit && (
                <Button variant="secondary" onClick={onExit}>
                  Back to setup
                </Button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
