"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Bomb, Check, Heart, Pause, Play, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { GameOver, type GameProps, QuestionPanel, TeamStrip, useDeck } from "./shared";

const LIVES = 3;
const newFuse = () => 20 + Math.floor(Math.random() * 21); // 20 to 40 seconds

export function BombDefusalGame({ questions, teamNames, onRestart, onExit }: GameProps) {
  const deck = useDeck(questions.length);
  const [lives, setLives] = useState(() => teamNames.map(() => LIVES));
  const [holder, setHolder] = useState(0);
  const [fuse, setFuse] = useState(newFuse);
  const [left, setLeft] = useState(fuse);
  const [paused, setPaused] = useState(false);
  const [boom, setBoom] = useState(false);

  const alive = lives.map((l) => l > 0);
  const aliveCount = alive.filter(Boolean).length;
  const done = aliveCount <= 1;
  const q = questions[deck.index];

  useEffect(() => {
    if (paused || boom || done) return;
    const t = window.setInterval(() => setLeft((s) => s - 1), 1000);
    return () => window.clearInterval(t);
  }, [paused, boom, done]);

  useEffect(() => {
    if (left <= 0 && !boom) {
      setBoom(true);
      setLives((ls) => ls.map((l, i) => (i === holder ? Math.max(0, l - 1) : l)));
    }
  }, [left, boom, holder]);

  const nextAlive = (from: number, ls = lives) => {
    for (let step = 1; step <= teamNames.length; step++) {
      const i = (from + step) % teamNames.length;
      if (ls[i] > 0) return i;
    }
    return from;
  };

  const pass = () => {
    setHolder((h) => nextAlive(h));
    deck.next();
  };

  const nextRound = () => {
    const f = newFuse();
    setFuse(f);
    setLeft(f);
    setBoom(false);
    if (lives[holder] <= 0) setHolder((h) => nextAlive(h));
    deck.next();
  };

  const danger = left <= 5;
  const ranking = teamNames
    .map((name, index) => ({ name, index, detail: `${lives[index]} ${lives[index] === 1 ? "life" : "lives"}` }))
    .sort((a, b) => lives[b.index] - lives[a.index]);

  return (
    <div className="flex flex-col gap-6">
      <TeamStrip
        teamNames={teamNames}
        active={done || boom ? null : holder}
        out={alive.map((a) => !a)}
        values={lives.map((l, i) => (
          <span key={i} className="flex gap-0.5" aria-label={`${l} lives`}>
            {Array.from({ length: LIVES }, (_, k) => (
              <Heart key={k} className={cn("size-4", k < l ? "fill-coral-500 text-coral-500" : "text-slate-300")} aria-hidden="true" />
            ))}
          </span>
        ))}
      />

      <div className="grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
        <div className="flex flex-col items-center gap-4 rounded-3xl bg-ink p-6 text-white shadow-card">
          <motion.div animate={danger && !paused && !boom ? { rotate: [-8, 8, -8] } : { rotate: 0 }} transition={{ duration: 0.25, repeat: Infinity }}>
            <Bomb className={cn("size-24", danger ? "text-coral-400" : "text-white")} strokeWidth={1.5} aria-hidden="true" />
          </motion.div>
          <p className={cn("font-display text-6xl font-black tabular-nums", danger ? "text-coral-400" : "text-white")} aria-live="polite">
            0:{String(Math.max(0, left)).padStart(2, "0")}
          </p>
          <div className="h-3 w-full overflow-hidden rounded-full bg-white/15">
            <motion.div className={cn("h-full rounded-full", danger ? "bg-coral-500" : "bg-amber-400")} animate={{ width: `${(Math.max(0, left) / fuse) * 100}%` }} />
          </div>
          <p className="text-center font-semibold text-slate-300">
            {teamNames[holder]} {boom ? "were holding it" : "hold the bomb"}
          </p>
          {!boom && !done && (
            <Button variant="secondary" size="sm" onClick={() => setPaused((p) => !p)}>
              {paused ? <Play className="size-4" aria-hidden="true" /> : <Pause className="size-4" aria-hidden="true" />}
              {paused ? "Resume" : "Pause"}
            </Button>
          )}
        </div>

        <AnimatePresence mode="wait">
          {boom && !done ? (
            <motion.div
              key="boom"
              initial={{ scale: 0.7, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="flex flex-col items-start justify-center gap-4 rounded-3xl bg-coral-500 p-8 text-white shadow-card"
            >
              <p className="font-display text-6xl font-black">BOOM!</p>
              <p className="text-xl font-semibold">
                {teamNames[holder]} lose a life.{" "}
                {lives[holder] === 0 ? "They're out of the game!" : `${lives[holder]} left.`}
              </p>
              <Button variant="secondary" size="lg" onClick={nextRound}>
                Light a new fuse
              </Button>
            </motion.div>
          ) : (
            !done &&
            q && (
              <QuestionPanel
                key={deck.key}
                prompt={q.prompt}
                answer={q.answer}
                media={q.media}
                label={`${teamNames[holder]} to answer`}
                labelIndex={holder}
                actions={
                  <>
                    <Button variant="success" onClick={pass} disabled={paused}>
                      <Check className="size-4" strokeWidth={3} aria-hidden="true" /> Correct: pass the bomb
                    </Button>
                    <Button variant="danger" onClick={deck.next} disabled={paused}>
                      <X className="size-4" strokeWidth={3} aria-hidden="true" /> Wrong: next question
                    </Button>
                  </>
                }
              />
            )
          )}
        </AnimatePresence>
      </div>

      <GameOver
        open={done}
        title={`${teamNames[alive.indexOf(true)] ?? teamNames[0]} survive!`}
        ranking={ranking}
        onAgain={onRestart}
        onExit={onExit}
      />
    </div>
  );
}
