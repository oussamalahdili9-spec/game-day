"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowRightLeft, Check, Eye, Gift, HandCoins, RotateCcw, Sparkles, TrendingDown, Trophy, X } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { MediaView } from "@/components/media/MediaView";
import { Button } from "@/components/ui/Button";
import { TEAM_COLORS } from "@/lib/accents";
import type { PlayableQuestion } from "@/lib/types";
import { cn, seededRandom, shuffle } from "@/lib/utils";

type PowerId = "bonus" | "steal" | "swap" | "oops";

interface Tile {
  n: number;
  kind: "question" | "power";
  questionIndex: number;
  power: PowerId;
  points: number;
  openedBy: number | null;
  result: "correct" | "wrong" | "power" | null;
}

const POWERS: Record<PowerId, { label: string; detail: string; icon: typeof Gift; tone: string }> = {
  bonus: { label: "Bonus +15", detail: "Free points for your team!", icon: Gift, tone: "bg-emerald-500" },
  steal: { label: "Steal 10", detail: "Take 10 points from the leading team.", icon: HandCoins, tone: "bg-amber-400" },
  swap: { label: "Swap scores", detail: "Swap scores with the leading team.", icon: ArrowRightLeft, tone: "bg-sky-500" },
  oops: { label: "Oops −10", detail: "Your team loses 10 points.", icon: TrendingDown, tone: "bg-coral-500" },
};

const TILE_TONES = [
  "bg-brand-500 shadow-[0_5px_0_var(--color-brand-800)]",
  "bg-coral-500 shadow-[0_5px_0_var(--color-coral-700)]",
  "bg-emerald-500 shadow-[0_5px_0_var(--color-emerald-700)]",
  "bg-amber-400 shadow-[0_5px_0_var(--color-amber-600)] text-ink",
  "bg-sky-500 shadow-[0_5px_0_var(--color-sky-700)]",
  "bg-rose-500 shadow-[0_5px_0_var(--color-rose-700)]",
];

function buildTiles(questionCount: number, seed: string, maxTiles: number): Tile[] {
  const rand = seededRandom(seed);
  const qCount = Math.min(questionCount, maxTiles - Math.max(2, Math.round(maxTiles / 5)));
  const powerCount = Math.min(Math.max(2, Math.round(qCount / 4)), maxTiles - qCount);
  const questionOrder = shuffle(
    Array.from({ length: questionCount }, (_, i) => i),
    rand,
  ).slice(0, qCount);
  const powerIds: PowerId[] = ["bonus", "steal", "swap", "oops"];
  const items: Array<Omit<Tile, "n">> = [
    ...questionOrder.map((qi) => ({
      kind: "question" as const,
      questionIndex: qi,
      power: "bonus" as PowerId,
      points: [10, 15, 20, 25][Math.floor(rand() * 4)],
      openedBy: null,
      result: null,
    })),
    ...Array.from({ length: powerCount }, (_, i) => ({
      kind: "power" as const,
      questionIndex: -1,
      power: powerIds[(i + Math.floor(rand() * 4)) % 4],
      points: 0,
      openedBy: null,
      result: null,
    })),
  ];
  return shuffle(items, rand).map((t, i) => ({ ...t, n: i + 1 }));
}

export interface TileGridGameProps {
  questions: PlayableQuestion[];
  teamNames: string[];
  seed: string;
  maxTiles?: number;
  compact?: boolean;
  className?: string;
  onExit?: () => void;
}

export function TileGridGame({ questions, teamNames, seed, maxTiles = 24, compact = false, className, onExit }: TileGridGameProps) {
  const [round, setRound] = useState(0);
  const [tiles, setTiles] = useState<Tile[]>(() => buildTiles(questions.length, `${seed}-0`, maxTiles));
  const [scores, setScores] = useState<number[]>(() => teamNames.map(() => 0));
  const [turn, setTurn] = useState(0);
  const [active, setActive] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [effect, setEffect] = useState<string | null>(null);

  const done = tiles.every((t) => t.result !== null);
  const activeTile = active !== null ? tiles.find((t) => t.n === active) ?? null : null;
  const activeQ = activeTile?.kind === "question" ? questions[activeTile.questionIndex] : undefined;
  // A picture question opens full screen on a projector so the picture can be big.
  const bigCard = !!activeQ?.media && !compact;
  const [portalReady, setPortalReady] = useState(false);
  useEffect(() => setPortalReady(true), []);
  const leaderIndex = (exclude: number) =>
    scores.reduce((best, s, i) => (i !== exclude && (best === -1 || s > scores[best]) ? i : best), -1);

  const reset = () => {
    const nextRound = round + 1;
    setRound(nextRound);
    setTiles(buildTiles(questions.length, `${seed}-${nextRound}`, maxTiles));
    setScores(teamNames.map(() => 0));
    setTurn(0);
    setActive(null);
    setRevealed(false);
    setEffect(null);
  };

  const open = (tile: Tile) => {
    if (tile.result || active !== null) return;
    setRevealed(false);
    setEffect(null);
    setActive(tile.n);
    if (tile.kind === "power") {
      const next = [...scores];
      const leader = leaderIndex(turn);
      let message = POWERS[tile.power].detail;
      if (tile.power === "bonus") next[turn] += 15;
      if (tile.power === "oops") next[turn] -= 10;
      if (tile.power === "steal") {
        if (leader >= 0 && next[leader] > 0) {
          const amount = Math.min(10, next[leader]);
          next[leader] -= amount;
          next[turn] += amount;
          message = `${teamNames[turn]} take ${amount} points from ${teamNames[leader]}.`;
        } else message = "Nobody has points to steal yet. Better luck next time!";
      }
      if (tile.power === "swap") {
        if (leader >= 0 && next[leader] > next[turn]) {
          [next[turn], next[leader]] = [next[leader], next[turn]];
          message = `${teamNames[turn]} swap scores with ${teamNames[leader]}.`;
        } else message = "You're already in front, so nothing changes.";
      }
      setScores(next);
      setEffect(message);
      setTiles((ts) => ts.map((t) => (t.n === tile.n ? { ...t, openedBy: turn, result: "power" } : t)));
    }
  };

  const mark = (correct: boolean) => {
    if (!activeTile) return;
    if (correct) setScores((s) => s.map((v, i) => (i === turn ? v + activeTile.points : v)));
    setTiles((ts) => ts.map((t) => (t.n === activeTile.n ? { ...t, openedBy: turn, result: correct ? "correct" : "wrong" } : t)));
    finishTurn();
  };

  const finishTurn = () => {
    setActive(null);
    setRevealed(false);
    setEffect(null);
    setTurn((t) => (t + 1) % teamNames.length);
  };

  const ranking = teamNames
    .map((name, i) => ({ name, i, score: scores[i] }))
    .sort((a, b) => b.score - a.score);
  const cols = compact ? "grid-cols-4" : tiles.length > 16 ? "grid-cols-4 sm:grid-cols-5 lg:grid-cols-6" : "grid-cols-3 sm:grid-cols-4";

  const questionCard = (
        <AnimatePresence>
          {activeTile && (
            <motion.div
              className={cn(
                "grid place-items-center p-3 backdrop-blur-[2px]",
                bigCard ? "fixed inset-0 z-40 overflow-y-auto bg-ink/60 sm:p-6" : "absolute z-10 rounded-2xl bg-ink/40",
                !bigCard && (compact ? "-inset-x-1 -inset-y-14 sm:inset-0" : "inset-0"),
              )}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <motion.div
                role="dialog"
                aria-label={activeTile.kind === "power" ? "Power-up" : `Question for ${teamNames[turn]}`}
                className={cn("w-full rounded-3xl bg-white shadow-lift", compact ? "max-w-md p-5" : bigCard ? "max-w-5xl p-5 sm:p-8" : "max-w-2xl p-6 sm:p-8")}
                initial={{ scale: 0.85, rotateX: -25, y: 20 }}
                animate={{ scale: 1, rotateX: 0, y: 0 }}
                exit={{ scale: 0.9, opacity: 0 }}
                transition={{ type: "spring", stiffness: 320, damping: 24 }}
              >
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <span className={cn("rounded-full px-3 py-1 text-sm font-extrabold", TEAM_COLORS[turn % TEAM_COLORS.length].bg, TEAM_COLORS[turn % TEAM_COLORS.length].text)}>
                    {teamNames[turn]}
                  </span>
                  <span className="text-sm font-semibold text-ink-soft">Tile {activeTile.n}</span>
                  {activeTile.kind === "question" && (
                    <span className="ml-auto rounded-full bg-amber-100 px-3 py-1 text-sm font-extrabold text-amber-800">
                      {activeTile.points} points
                    </span>
                  )}
                </div>

                {activeTile.kind === "power" ? (
                  <div className="flex flex-col items-start gap-4">
                    <div className="flex items-center gap-3">
                      <span className={cn("grid size-14 place-items-center rounded-2xl text-white", POWERS[activeTile.power].tone)}>
                        {(() => {
                          const Icon = POWERS[activeTile.power].icon;
                          return <Icon className="size-7" aria-hidden="true" />;
                        })()}
                      </span>
                      <div>
                        <p className="flex items-center gap-1.5 text-sm font-bold uppercase tracking-wide text-brand-600">
                          <Sparkles className="size-4" aria-hidden="true" /> Power-up
                        </p>
                        <p className={cn("font-display font-black text-ink", compact ? "text-2xl" : "text-3xl")}>
                          {POWERS[activeTile.power].label}
                        </p>
                      </div>
                    </div>
                    <p className={cn("text-ink-soft", compact ? "text-base" : "text-lg")}>{effect}</p>
                    <Button onClick={finishTurn} size={compact ? "sm" : "md"}>
                      Next team
                    </Button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-4">
                    <p className={cn("font-display font-black leading-tight text-ink", compact ? "text-xl" : activeQ?.media ? "text-2xl sm:text-3xl" : "text-3xl sm:text-4xl")}>
                      {activeQ?.prompt.trim() || (activeQ?.media ? "Look at the picture!" : "")}
                    </p>
                    {activeQ?.media && (
                      <MediaView
                        media={activeQ.media}
                        zoomable={!compact}
                        className={cn("w-full p-3", compact ? "h-40" : "h-[min(52vh,600px)] min-h-48")}
                      />
                    )}
                    <AnimatePresence>
                      {revealed && (
                        <motion.p
                          initial={{ opacity: 0, y: -6 }}
                          animate={{ opacity: 1, y: 0 }}
                          className={cn("rounded-2xl bg-emerald-50 px-4 py-2.5 font-bold text-emerald-800", compact ? "text-base" : "text-xl")}
                        >
                          Answer: {activeQ?.answer}
                        </motion.p>
                      )}
                    </AnimatePresence>
                    <div className="flex flex-wrap gap-2.5">
                      {!revealed && (
                        <Button variant="secondary" size={compact ? "sm" : "md"} onClick={() => setRevealed(true)}>
                          <Eye className="size-4" aria-hidden="true" /> Show answer
                        </Button>
                      )}
                      <Button variant="success" size={compact ? "sm" : "md"} onClick={() => mark(true)}>
                        <Check className="size-4" strokeWidth={3} aria-hidden="true" /> Correct
                      </Button>
                      <Button variant="danger" size={compact ? "sm" : "md"} onClick={() => mark(false)}>
                        <X className="size-4" strokeWidth={3} aria-hidden="true" /> Wrong
                      </Button>
                    </div>
                  </div>
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
  );

  return (
    <div className={cn("relative flex flex-col", compact ? "gap-3" : "gap-5", className)}>
      {/* Scoreboard */}
      <div className={cn("flex flex-wrap items-center", compact ? "gap-2" : "gap-3")} role="list" aria-label="Team scores">
        {teamNames.map((name, i) => {
          const color = TEAM_COLORS[i % TEAM_COLORS.length];
          const isTurn = i === turn && !done;
          return (
            <div
              key={name + i}
              role="listitem"
              className={cn(
                "flex items-center gap-2.5 rounded-2xl bg-white pr-4 ring-2 transition-all",
                compact ? "py-1 pl-1" : "py-1.5 pl-1.5",
                isTurn ? "ring-ink shadow-card" : "ring-slate-200",
              )}
            >
              <span className={cn("grid place-items-center rounded-xl font-display font-black", color.bg, color.text, compact ? "size-8 text-sm" : "size-10")}>
                {i + 1}
              </span>
              <span className={cn("font-display font-extrabold text-ink", compact ? "text-sm" : "text-base")}>{name}</span>
              <motion.span
                key={scores[i]}
                initial={{ scale: 1.4, color: "#5b3ff5" }}
                animate={{ scale: 1, color: "#1a1847" }}
                className={cn("font-display font-black tabular-nums", compact ? "text-lg" : "text-2xl")}
              >
                {scores[i]}
              </motion.span>
              {isTurn && !compact && (
                <span className="rounded-full bg-ink px-2 py-0.5 text-xs font-bold text-white">Your turn</span>
              )}
            </div>
          );
        })}
      </div>

      {/* Board */}
      <div className="relative">
        <div className={cn("grid", cols, compact ? "gap-2.5" : "gap-3 sm:gap-4")}>
          {tiles.map((tile, i) => {
            const opened = tile.result !== null;
            const team = tile.openedBy !== null ? TEAM_COLORS[tile.openedBy % TEAM_COLORS.length] : null;
            const PowerIcon = POWERS[tile.power].icon;
            return (
              <motion.button
                key={`${round}-${tile.n}`}
                type="button"
                onClick={() => open(tile)}
                disabled={opened || active !== null}
                aria-label={opened ? `Tile ${tile.n}, already played` : `Open tile ${tile.n}`}
                whileHover={opened ? undefined : { y: -3 }}
                whileTap={opened ? undefined : { scale: 0.95 }}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0, transition: { delay: Math.min(i * 0.02, 0.4) } }}
                className={cn(
                  "relative grid aspect-[4/3] place-items-center rounded-2xl font-display font-black text-white transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-300 disabled:cursor-default",
                  compact ? "text-2xl" : "text-3xl sm:text-4xl",
                  opened ? "bg-slate-100 text-slate-300 shadow-none" : TILE_TONES[i % TILE_TONES.length],
                )}
              >
                {opened ? (
                  <span className="flex flex-col items-center gap-1">
                    {tile.result === "power" ? (
                      <PowerIcon className={cn(compact ? "size-6" : "size-8", "text-slate-400")} aria-hidden="true" />
                    ) : tile.result === "correct" ? (
                      <Check className={cn(compact ? "size-6" : "size-8", "text-emerald-500")} strokeWidth={3} aria-hidden="true" />
                    ) : (
                      <X className={cn(compact ? "size-6" : "size-8", "text-slate-400")} strokeWidth={3} aria-hidden="true" />
                    )}
                    {team && <span className={cn("block h-1.5 w-8 rounded-full", team.bg)} aria-hidden="true" />}
                  </span>
                ) : (
                  tile.n
                )}
              </motion.button>
            );
          })}
        </div>

        {/* Question / power-up card (a picture question opens full screen, above everything) */}
        {bigCard && portalReady ? createPortal(questionCard, document.body) : questionCard}
        {/* Winner */}
        <AnimatePresence>
          {done && (
            <motion.div
              className="absolute inset-0 z-20 grid place-items-center rounded-2xl bg-ink/50 p-3 backdrop-blur-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              <motion.div
                className={cn("w-full rounded-3xl bg-white text-center shadow-lift", compact ? "max-w-sm p-5" : "max-w-md p-8")}
                initial={{ scale: 0.8, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                transition={{ type: "spring", stiffness: 260, damping: 18 }}
              >
                <motion.div
                  className="mx-auto mb-3 grid size-16 place-items-center rounded-2xl bg-amber-400 text-ink shadow-[0_5px_0_var(--color-amber-600)]"
                  animate={{ rotate: [0, -8, 8, 0] }}
                  transition={{ duration: 0.8, repeat: 2 }}
                >
                  <Trophy className="size-8" aria-hidden="true" />
                </motion.div>
                <p className={cn("font-display font-black text-ink", compact ? "text-2xl" : "text-3xl")}>
                  {ranking[0].score === ranking[1]?.score ? "It's a tie!" : `${ranking[0].name} win!`}
                </p>
                <ol className="mt-4 flex flex-col gap-2 text-left">
                  {ranking.map((r, place) => (
                    <li key={r.i} className="flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-2">
                      <span className="w-5 font-display font-black text-ink-soft">{place + 1}</span>
                      <span className={cn("size-3 rounded-full", TEAM_COLORS[r.i % TEAM_COLORS.length].bg)} aria-hidden="true" />
                      <span className="flex-1 font-bold text-ink">{r.name}</span>
                      <span className="font-display font-black tabular-nums">{r.score}</span>
                    </li>
                  ))}
                </ol>
                <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                  <Button onClick={reset} size={compact ? "sm" : "md"}>
                    <RotateCcw className="size-4" aria-hidden="true" /> Play again
                  </Button>
                  {onExit && (
                    <Button variant="secondary" onClick={onExit} size={compact ? "sm" : "md"}>
                      Finish
                    </Button>
                  )}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
