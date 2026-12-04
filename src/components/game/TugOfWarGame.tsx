"use client";

import { motion } from "framer-motion";
import { SkipForward } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { GameOver, type GameProps, QuestionPanel, teamColor, useDeck } from "./shared";

const STEPS = 5;

export function TugOfWarGame({ questions, teamNames, onRestart, onExit }: GameProps) {
  const [a, b] = [teamNames[0], teamNames[1]];
  const deck = useDeck(questions.length);
  const [pos, setPos] = useState(0); // negative = team A side, positive = team B side
  const [lastPull, setLastPull] = useState<0 | 1 | null>(null);
  const winner = pos <= -STEPS ? 0 : pos >= STEPS ? 1 : null;
  const q = questions[deck.index];

  const pull = (team: 0 | 1) => {
    setLastPull(team);
    setPos((p) => p + (team === 0 ? -1 : 1));
    deck.next();
  };

  const knotLeft = 50 + (pos / STEPS) * 38;

  return (
    <div className="flex flex-col gap-6">
      <div className="relative overflow-hidden rounded-3xl bg-white p-6 shadow-card ring-1 ring-slate-200 sm:p-8">
        <div className="mb-6 flex items-center justify-between gap-4">
          {[a, b].map((name, i) => (
            <div key={name} className={cn("flex items-center gap-3", i === 1 && "flex-row-reverse text-right")}>
              <span className={cn("grid size-12 place-items-center rounded-2xl font-display text-xl font-black", teamColor(i).bg, teamColor(i).text)}>
                {i === 0 ? "A" : "B"}
              </span>
              <div>
                <p className="font-display text-xl font-black text-ink">{name}</p>
                <p className="text-sm font-semibold text-ink-soft">
                  {i === 0 ? Math.max(0, -pos) : Math.max(0, pos)} of {STEPS} pulls ahead
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="relative h-36" aria-label={`Rope position: ${pos === 0 ? "even" : pos < 0 ? `${a} leading` : `${b} leading`}`} role="img">
          <div className={cn("absolute inset-y-0 left-0 w-[12%] rounded-2xl opacity-20", teamColor(0).bg)} />
          <div className={cn("absolute inset-y-0 right-0 w-[12%] rounded-2xl opacity-20", teamColor(1).bg)} />
          <div className="absolute inset-y-0 left-[12%] w-1 rounded-full bg-ink/25" />
          <div className="absolute inset-y-0 right-[12%] w-1 rounded-full bg-ink/25" />
          <div className="absolute inset-y-2 left-1/2 w-1.5 -translate-x-1/2 rounded-full bg-coral-500" />
          <span className="absolute -top-1 left-1/2 -translate-x-1/2 rounded-full bg-coral-500 px-2 py-0.5 text-xs font-black text-white">
            CENTER
          </span>
          <motion.div
            className="absolute left-[2%] right-[2%] top-1/2 h-4 -translate-y-1/2 rounded-full bg-[repeating-linear-gradient(60deg,#c08a4a_0_8px,#a46f34_8px_16px)] shadow-inner"
            animate={{ x: lastPull === null ? 0 : [0, lastPull === 0 ? -10 : 10, 0] }}
            transition={{ duration: 0.4 }}
            key={pos}
          />
          <motion.div
            className="absolute top-1/2 grid size-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-emerald-500 shadow-[0_5px_0_var(--color-emerald-700)] ring-4 ring-white"
            animate={{ left: `${knotLeft}%` }}
            transition={{ type: "spring", stiffness: 200, damping: 14 }}
          >
            <span className="size-4 rounded-full bg-white" />
          </motion.div>
        </div>
      </div>

      {winner === null && q && (
        <QuestionPanel
          key={deck.key}
          prompt={q.prompt}
          answer={q.answer}
          media={q.media}
          label="Both teams: first right answer pulls!"
          labelIndex={6}
          actions={
            <>
              <Button variant="primary" onClick={() => pull(0)}>
                {a} pull
              </Button>
              <Button variant="danger" onClick={() => pull(1)}>
                {b} pull
              </Button>
              <Button variant="ghost" onClick={deck.next}>
                <SkipForward className="size-4" aria-hidden="true" /> Skip
              </Button>
            </>
          }
        />
      )}

      <GameOver
        open={winner !== null}
        title={`${winner === 0 ? a : b} win the tug of war!`}
        ranking={[
          { name: winner === 0 ? a : b, index: winner ?? 0, detail: "Winner" },
          { name: winner === 0 ? b : a, index: winner === 0 ? 1 : 0, detail: "Runner-up" },
        ]}
        onAgain={onRestart}
        onExit={onExit}
      />
    </div>
  );
}
