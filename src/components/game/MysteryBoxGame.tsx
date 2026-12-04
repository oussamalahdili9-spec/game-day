"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, Gift, HandHeart, PackageOpen, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { GameOver, type GameProps, QuestionPanel, TeamStrip, teamColor, useDeck } from "./shared";

type Box = { label: string; apply: (score: number) => number; good: boolean };
const BOXES: Box[] = [
  { label: "+10", apply: (s) => s + 10, good: true },
  { label: "+20", apply: (s) => s + 20, good: true },
  { label: "+30", apply: (s) => s + 30, good: true },
  { label: "+50", apply: (s) => s + 50, good: true },
  { label: "−10", apply: (s) => s - 10, good: false },
  { label: "−20", apply: (s) => s - 20, good: false },
  { label: "−30", apply: (s) => s - 30, good: false },
  { label: "×2", apply: (s) => s * 2, good: true },
];

type Phase = "question" | "choose" | "give" | "reveal";

export function MysteryBoxGame({ questions, teamNames, onRestart, onExit }: GameProps) {
  const rounds = Math.max(teamNames.length * 3, Math.min(questions.length, teamNames.length * 5));
  const deck = useDeck(questions.length);
  const [scores, setScores] = useState(() => teamNames.map(() => 0));
  const [turn, setTurn] = useState(0);
  const [played, setPlayed] = useState(0);
  const [phase, setPhase] = useState<Phase>("question");
  const [box, setBox] = useState<Box | null>(null);
  const [receiver, setReceiver] = useState<number | null>(null);
  const done = played >= rounds;
  const q = questions[deck.index];

  const nextTurn = () => {
    setPlayed((p) => p + 1);
    setTurn((t) => (t + 1) % teamNames.length);
    setPhase("question");
    setBox(null);
    setReceiver(null);
    deck.next();
  };

  const open = (team: number) => {
    const picked = BOXES[Math.floor(Math.random() * BOXES.length)];
    setBox(picked);
    setReceiver(team);
    setScores((s) => s.map((v, i) => (i === team ? picked.apply(v) : v)));
    setPhase("reveal");
  };

  const ranking = teamNames.map((name, index) => ({ name, index, detail: `${scores[index]}` })).sort((x, y) => Number(y.detail) - Number(x.detail));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <TeamStrip teamNames={teamNames} active={done ? null : turn} values={scores} />
        <span className="rounded-full bg-white px-3 py-1.5 text-sm font-bold text-ink-soft ring-1 ring-slate-200">
          Box {Math.min(played + 1, rounds)} of {rounds}
        </span>
      </div>

      {!done && phase === "question" && q && (
        <QuestionPanel
          key={deck.key}
          prompt={q.prompt}
          answer={q.answer}
          media={q.media}
          label={`${teamNames[turn]} to answer`}
          labelIndex={turn}
          actions={
            <>
              <Button variant="success" onClick={() => setPhase("choose")}>
                <Check className="size-4" strokeWidth={3} aria-hidden="true" /> Correct
              </Button>
              <Button variant="danger" onClick={nextTurn}>
                <X className="size-4" strokeWidth={3} aria-hidden="true" /> Wrong
              </Button>
            </>
          }
        />
      )}

      {!done && phase !== "question" && (
        <div className="grid items-center gap-8 rounded-3xl bg-white p-8 shadow-card ring-1 ring-slate-200 md:grid-cols-[auto_1fr]">
          <div className="relative mx-auto grid size-48 place-items-center">
            <AnimatePresence mode="wait">
              {phase === "reveal" && box ? (
                <motion.div
                  key="open"
                  initial={{ scale: 0.3, rotate: -30 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: "spring", stiffness: 260, damping: 12 }}
                  className={cn(
                    "grid size-44 place-items-center rounded-[32px] font-display text-6xl font-black text-white",
                    box.good ? "bg-emerald-500 shadow-[0_8px_0_var(--color-emerald-700)]" : "bg-coral-500 shadow-[0_8px_0_var(--color-coral-700)]",
                  )}
                >
                  {box.label}
                </motion.div>
              ) : (
                <motion.div
                  key="closed"
                  animate={{ y: [0, -10, 0], rotate: [0, -3, 3, 0] }}
                  transition={{ duration: 1.6, repeat: Infinity }}
                  className="grid size-44 place-items-center rounded-[32px] bg-amber-400 shadow-[0_8px_0_var(--color-amber-600)]"
                >
                  <Gift className="size-20 text-ink" aria-hidden="true" />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="flex flex-col gap-4">
            {phase === "choose" && (
              <>
                <p className="font-display text-3xl font-black text-ink">{teamNames[turn]} won a mystery box!</p>
                <p className="text-lg text-ink-soft">Keep it, or give it to another team. It could be great, or it could be a trap.</p>
                <div className="flex flex-wrap gap-3">
                  <Button size="lg" variant="success" onClick={() => open(turn)}>
                    <PackageOpen className="size-5" aria-hidden="true" /> Keep it
                  </Button>
                  <Button size="lg" variant="secondary" onClick={() => setPhase("give")} disabled={teamNames.length < 2}>
                    <HandHeart className="size-5" aria-hidden="true" /> Give it away
                  </Button>
                </div>
              </>
            )}
            {phase === "give" && (
              <>
                <p className="font-display text-3xl font-black text-ink">Who gets the box?</p>
                <div className="flex flex-wrap gap-3">
                  {teamNames.map((name, i) =>
                    i === turn ? null : (
                      <button
                        key={name + i}
                        type="button"
                        onClick={() => open(i)}
                        className={cn(
                          "h-12 rounded-xl px-5 font-display font-extrabold transition hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-300",
                          teamColor(i).bg,
                          teamColor(i).text,
                        )}
                      >
                        {name}
                      </button>
                    ),
                  )}
                </div>
              </>
            )}
            {phase === "reveal" && box && receiver !== null && (
              <>
                <p className="font-display text-3xl font-black text-ink">
                  {box.good ? "Lucky!" : "Ouch!"} {teamNames[receiver]} get {box.label}
                </p>
                <p className="text-lg text-ink-soft">
                  {receiver === turn ? `${teamNames[turn]} kept the box.` : `${teamNames[turn]} gave the box to ${teamNames[receiver]}.`}
                </p>
                <Button size="lg" onClick={nextTurn} className="self-start">
                  Next team
                </Button>
              </>
            )}
          </div>
        </div>
      )}

      <GameOver
        open={done}
        title={ranking[0].detail === ranking[1]?.detail ? "It's a tie!" : `${ranking[0].name} win!`}
        ranking={ranking}
        onAgain={onRestart}
        onExit={onExit}
      />
    </div>
  );
}
