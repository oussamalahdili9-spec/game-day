"use client";

import { motion } from "framer-motion";
import { Castle, Check, Coins, Shield, Swords, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { GameOver, type GameProps, QuestionPanel, teamColor, useDeck } from "./shared";

const WALLS = 3;
const SHIELD_COST = 1;
const ATTACK_COST = 2;

interface Kingdom {
  walls: number;
  shield: boolean;
  coins: number;
}

export function CastleSiegeGame({ questions, teamNames, onRestart, onExit }: GameProps) {
  const maxTurns = teamNames.length * 8;
  const deck = useDeck(questions.length);
  const [kingdoms, setKingdoms] = useState<Kingdom[]>(() => teamNames.map(() => ({ walls: WALLS, shield: false, coins: 0 })));
  const [turn, setTurn] = useState(0);
  const [turns, setTurns] = useState(0);
  const [spending, setSpending] = useState(false);
  const [log, setLog] = useState<string | null>(null);

  const standing = kingdoms.map((k) => k.walls > 0);
  const done = standing.filter(Boolean).length <= 1 || turns >= maxTurns;
  const q = questions[deck.index];
  const me = kingdoms[turn];

  const advance = (ks: Kingdom[] = kingdoms) => {
    setSpending(false);
    setTurns((t) => t + 1);
    deck.next();
    setTurn((t) => {
      for (let step = 1; step <= teamNames.length; step++) {
        const i = (t + step) % teamNames.length;
        if (ks[i].walls > 0) return i;
      }
      return t;
    });
  };

  const update = (i: number, patch: Partial<Kingdom>) => setKingdoms((ks) => ks.map((k, j) => (j === i ? { ...k, ...patch } : k)));

  const correct = () => {
    update(turn, { coins: me.coins + 1 });
    setLog(`${teamNames[turn]} earn a coin.`);
    setSpending(true);
  };

  const shield = () => {
    update(turn, { coins: me.coins - SHIELD_COST, shield: true });
    setLog(`${teamNames[turn]} raise a shield.`);
    advance();
  };

  const attack = (target: number) => {
    const t = kingdoms[target];
    const next = kingdoms.map((k, j) => {
      if (j === turn) return { ...k, coins: k.coins - ATTACK_COST };
      if (j === target) return t.shield ? { ...k, shield: false } : { ...k, walls: k.walls - 1 };
      return k;
    });
    setKingdoms(next);
    setLog(
      t.shield
        ? `${teamNames[turn]} attack ${teamNames[target]}, but the shield blocks it!`
        : `${teamNames[turn]} knock down a wall of ${teamNames[target]}'s castle!`,
    );
    advance(next);
  };

  const ranking = teamNames
    .map((name, index) => ({ name, index, detail: `${kingdoms[index].walls} walls` }))
    .sort((a, b) => kingdoms[b.index].walls - kingdoms[a.index].walls || kingdoms[b.index].coins - kingdoms[a.index].coins);

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {teamNames.map((name, i) => {
          const k = kingdoms[i];
          const c = teamColor(i);
          return (
            <motion.div
              key={name + i}
              layout
              className={cn(
                "relative flex flex-col items-center gap-2 rounded-3xl bg-white p-5 ring-2 transition",
                i === turn && !done ? "shadow-card ring-ink" : "ring-slate-200",
                k.walls === 0 && "opacity-40 grayscale",
              )}
            >
              {k.shield && (
                <span className="absolute right-3 top-3 grid size-8 place-items-center rounded-full bg-sky-100 text-sky-600" title="Shield up">
                  <Shield className="size-5 fill-sky-200" aria-label="Shield up" />
                </span>
              )}
              <span className={cn("grid size-16 place-items-center rounded-2xl", c.bg, c.text)}>
                <Castle className="size-9" aria-hidden="true" />
              </span>
              <p className="font-display text-lg font-black text-ink">{name}</p>
              <div className="flex gap-1" aria-label={`${k.walls} of ${WALLS} walls`}>
                {Array.from({ length: WALLS }, (_, w) => (
                  <span key={w} className={cn("h-3 w-8 rounded-sm", w < k.walls ? "bg-slate-600" : "bg-slate-200")} />
                ))}
              </div>
              <p className="flex items-center gap-1.5 font-bold text-amber-700">
                <Coins className="size-4" aria-hidden="true" /> {k.coins} {k.coins === 1 ? "coin" : "coins"}
              </p>
            </motion.div>
          );
        })}
      </div>

      {log && <p className="rounded-2xl bg-white px-5 py-3 font-semibold text-ink ring-1 ring-slate-200" aria-live="polite">{log}</p>}

      {!done && !spending && q && (
        <QuestionPanel
          key={deck.key}
          prompt={q.prompt}
          answer={q.answer}
          media={q.media}
          label={`${teamNames[turn]} to answer`}
          labelIndex={turn}
          actions={
            <>
              <Button variant="success" onClick={correct}>
                <Check className="size-4" strokeWidth={3} aria-hidden="true" /> Correct: +1 coin
              </Button>
              <Button
                variant="danger"
                onClick={() => {
                  setLog(`${teamNames[turn]} miss this one.`);
                  advance();
                }}
              >
                <X className="size-4" strokeWidth={3} aria-hidden="true" /> Wrong
              </Button>
            </>
          }
        />
      )}

      {!done && spending && (
        <div className="flex flex-col gap-4 rounded-3xl bg-white p-6 shadow-card ring-1 ring-slate-200 sm:p-8">
          <p className="font-display text-3xl font-black text-ink">
            {teamNames[turn]} have {me.coins} {me.coins === 1 ? "coin" : "coins"}. What now?
          </p>
          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" onClick={shield} disabled={me.coins < SHIELD_COST || me.shield}>
              <Shield className="size-4" aria-hidden="true" /> {me.shield ? "Shield already up" : `Raise shield (${SHIELD_COST} coin)`}
            </Button>
            {teamNames.map((name, i) =>
              i === turn || kingdoms[i].walls === 0 ? null : (
                <Button key={name + i} variant="danger" onClick={() => attack(i)} disabled={me.coins < ATTACK_COST}>
                  <Swords className="size-4" aria-hidden="true" /> Attack {name} ({ATTACK_COST} coins)
                </Button>
              ),
            )}
            <Button variant="ghost" onClick={() => advance()}>
              Save coins
            </Button>
          </div>
        </div>
      )}

      <GameOver
        open={done}
        title={`${ranking[0].name} hold the kingdom!`}
        ranking={ranking}
        onAgain={onRestart}
        onExit={onExit}
      />
    </div>
  );
}
