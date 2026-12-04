"use client";

import { motion } from "framer-motion";
import { ArrowDown, Check, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { GameOver, type GameProps, QuestionPanel, TeamStrip, teamColor, useDeck } from "./shared";

const ROWS = 6;
const COLS = 7;
type Cell = 0 | 1 | null;

function findWin(board: Cell[][], team: 0 | 1): Array<[number, number]> | null {
  const dirs = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      for (const [dr, dc] of dirs) {
        const line: Array<[number, number]> = [];
        for (let k = 0; k < 4; k++) {
          const rr = r + dr * k;
          const cc = c + dc * k;
          if (rr < 0 || rr >= ROWS || cc < 0 || cc >= COLS || board[rr][cc] !== team) break;
          line.push([rr, cc]);
        }
        if (line.length === 4) return line;
      }
  return null;
}

export function ConnectFourGame({ questions, teamNames, onRestart, onExit }: GameProps) {
  const deck = useDeck(questions.length);
  const [board, setBoard] = useState<Cell[][]>(() => Array.from({ length: ROWS }, () => Array<Cell>(COLS).fill(null)));
  const [turn, setTurn] = useState<0 | 1>(0);
  const [dropping, setDropping] = useState(false);
  const [winLine, setWinLine] = useState<Array<[number, number]> | null>(null);
  const [hover, setHover] = useState<number | null>(null);

  const full = board.every((row) => row.every((c) => c !== null));
  const done = !!winLine || full;
  const winner = winLine ? board[winLine[0][0]][winLine[0][1]] : null;
  const q = questions[deck.index];

  const pass = () => {
    setDropping(false);
    setTurn((t) => (t === 0 ? 1 : 0));
    deck.next();
  };

  const drop = (col: number) => {
    if (!dropping) return;
    let row = -1;
    for (let r = ROWS - 1; r >= 0; r--) if (board[r][col] === null) { row = r; break; }
    if (row < 0) return;
    const next = board.map((r) => [...r]);
    next[row][col] = turn;
    setBoard(next);
    const line = findWin(next, turn);
    if (line) {
      setWinLine(line);
      setDropping(false);
    } else pass();
  };

  const isWinCell = (r: number, c: number) => !!winLine?.some(([wr, wc]) => wr === r && wc === c);
  const counts = [0, 1].map((t) => board.flat().filter((c) => c === t).length);

  return (
    <div className="flex flex-col gap-6">
      <TeamStrip teamNames={teamNames.slice(0, 2)} active={done ? null : turn} values={counts.map((n) => `${n} counters`)} />
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="mx-auto w-full max-w-xl">
          {dropping && (
            <p className="mb-3 flex items-center gap-2 font-display text-lg font-black text-ink">
              <ArrowDown className="size-5 animate-bounce text-brand-600" aria-hidden="true" />
              {teamNames[turn]}: pick a column to drop your counter
            </p>
          )}
          <div className="grid grid-cols-7 gap-2 rounded-3xl bg-sky-600 p-3 shadow-[0_8px_0_var(--color-sky-800)] sm:gap-2.5 sm:p-4">
            {Array.from({ length: COLS }, (_, c) => (
              <button
                key={c}
                type="button"
                onClick={() => drop(c)}
                onMouseEnter={() => setHover(c)}
                onMouseLeave={() => setHover(null)}
                disabled={!dropping || board[0][c] !== null}
                aria-label={`Drop in column ${c + 1}`}
                className={cn(
                  "flex flex-col gap-2 rounded-2xl p-0.5 transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300 sm:gap-2.5",
                  dropping && hover === c && "bg-white/20",
                  !dropping && "cursor-default",
                )}
              >
                {Array.from({ length: ROWS }, (_, r) => {
                  const cell = board[r][c];
                  return (
                    <span key={r} className="relative aspect-square w-full rounded-full bg-sky-900/40">
                      {cell !== null && (
                        <motion.span
                          initial={{ y: -(r + 1) * 56 }}
                          animate={{ y: 0 }}
                          transition={{ type: "spring", stiffness: 300, damping: 20 }}
                          className={cn(
                            "absolute inset-0 rounded-full",
                            teamColor(cell).bg,
                            isWinCell(r, c) && "ring-4 ring-white",
                          )}
                        />
                      )}
                    </span>
                  );
                })}
              </button>
            ))}
          </div>
        </div>

        {!done && !dropping && q && (
          <QuestionPanel
            className="order-first xl:order-none"
            key={deck.key}
            prompt={q.prompt}
            answer={q.answer}
            media={q.media}
            label={`${teamNames[turn]} to answer`}
            labelIndex={turn}
            actions={
              <>
                <Button variant="success" onClick={() => setDropping(true)}>
                  <Check className="size-4" strokeWidth={3} aria-hidden="true" /> Correct: drop a counter
                </Button>
                <Button variant="danger" onClick={pass}>
                  <X className="size-4" strokeWidth={3} aria-hidden="true" /> Wrong
                </Button>
              </>
            }
          />
        )}
      </div>

      <GameOver
        open={done}
        title={winner === null ? "The board is full: it's a draw!" : `${teamNames[winner]} connect four!`}
        ranking={[0, 1].map((i) => ({
          name: teamNames[i],
          index: i,
          detail: winner === null ? "Draw" : winner === i ? "Winner" : "Runner-up",
        })).sort((a, b) => Number(b.detail === "Winner") - Number(a.detail === "Winner"))}
        onAgain={onRestart}
        onExit={onExit}
      />
    </div>
  );
}
