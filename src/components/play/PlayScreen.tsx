"use client";

import { ArrowLeft, Check, Lock, Minus, Play, Plus, X } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { BombDefusalGame } from "@/components/game/BombDefusalGame";
import { CastleSiegeGame } from "@/components/game/CastleSiegeGame";
import { ConnectFourGame } from "@/components/game/ConnectFourGame";
import { MysteryBoxGame } from "@/components/game/MysteryBoxGame";
import { teamColor } from "@/components/game/shared";
import { MediaView } from "@/components/media/MediaView";
import { TileGridGame } from "@/components/game/TileGridGame";
import { TugOfWarGame } from "@/components/game/TugOfWarGame";
import { TierBadge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Logo } from "@/components/ui/Logo";
import { useUpgrade } from "@/components/upgrade/UpgradeProvider";
import { hasPro } from "@/lib/access";
import { ACCENTS } from "@/lib/accents";
import { useAuth } from "@/lib/auth";
import { LIMITS } from "@/lib/config";
import { GAME_MODES, getMode } from "@/lib/modes";
import { findSampleSet } from "@/lib/sample-sets";
import { useSets } from "@/lib/sets";
import type { ModeId } from "@/lib/types";
import { cn, plural } from "@/lib/utils";

const DEFAULT_NAMES = ["Rockets", "Comets", "Lightning", "Thunder", "Meteors", "Stars", "Jets", "Blazers"];
const TWO_TEAM_MODES: ModeId[] = ["tug-of-war", "connect-4"];

export function PlayScreen({ setId }: { setId: string }) {
  const params = useSearchParams();
  const { user, ready: authReady } = useAuth();
  const { getSet, ready: setsReady } = useSets();
  const { openUpgrade } = useUpgrade();

  const set = findSampleSet(setId) ?? getSet(setId);
  const isPro = hasPro(user?.plan);
  const teamLimit = isPro ? LIMITS.pro.teams : LIMITS.free.teams;

  const requested = params.get("mode") as ModeId | null;
  const [mode, setMode] = useState<ModeId>(GAME_MODES.some((m) => m.id === requested) ? (requested as ModeId) : "tile-grid");
  const [teamCount, setTeamCount] = useState(2);
  const [names, setNames] = useState<string[]>(DEFAULT_NAMES);
  const [playing, setPlaying] = useState(false);
  const [gameKey, setGameKey] = useState(0);

  const modeInfo = getMode(mode);
  const locked = modeInfo.tier === "pro" && !isPro;
  const fixedTwo = TWO_TEAM_MODES.includes(mode);
  const teams = (fixedTwo ? 2 : Math.min(teamCount, teamLimit));
  const teamNames = names.slice(0, teams).map((n, i) => n.trim() || DEFAULT_NAMES[i]);

  useEffect(() => {
    if (authReady && locked && requested === mode) openUpgrade(`${modeInfo.name} is a Pro game mode.`);
    // Only when the page first opens with a locked mode in the link.
  }, [authReady]); // eslint-disable-line

  if (!set) {
    if (!setsReady) return <div className="min-h-screen" />;
    return (
      <div className="grid min-h-screen place-items-center px-5">
        <div className="max-w-md text-center">
          <h1 className="text-3xl font-black text-ink">We couldn&apos;t find that question set</h1>
          <p className="mt-3 text-ink-soft">It may have been deleted, or it was saved in a different browser.</p>
          <div className="mt-6 flex justify-center gap-3">
            <ButtonLink href="/dashboard">My question sets</ButtonLink>
            <ButtonLink href="/play/demo" variant="secondary">
              Play the demo
            </ButtonLink>
          </div>
        </div>
      </div>
    );
  }

  const exitTo = user ? "/dashboard" : "/";
  const gameProps = {
    questions: set.questions,
    teamNames,
    onRestart: () => setGameKey((k) => k + 1),
    onExit: () => setPlaying(false),
  };

  if (playing) {
    return (
      <div className="min-h-screen bg-slate-100">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
          <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-5 sm:px-8">
            <Button variant="ghost" size="sm" onClick={() => setPlaying(false)}>
              <ArrowLeft className="size-4" aria-hidden="true" /> Setup
            </Button>
            <div className="min-w-0">
              <p className="truncate font-display font-black text-ink">{modeInfo.name}</p>
              <p className="truncate text-sm text-ink-soft">{set.title}</p>
            </div>
            <Button variant="secondary" size="sm" className="ml-auto" onClick={() => setPlaying(false)}>
              <X className="size-4" aria-hidden="true" /> End game
            </Button>
          </div>
        </header>
        <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
          {mode === "tile-grid" && (
            <TileGridGame key={gameKey} questions={set.questions} teamNames={teamNames} seed={`${set.id}-${gameKey}`} onExit={() => setPlaying(false)} />
          )}
          {mode === "tug-of-war" && <TugOfWarGame key={gameKey} {...gameProps} />}
          {mode === "mystery-box" && <MysteryBoxGame key={gameKey} {...gameProps} />}
          {mode === "bomb-defusal" && <BombDefusalGame key={gameKey} {...gameProps} />}
          {mode === "castle-siege" && <CastleSiegeGame key={gameKey} {...gameProps} />}
          {mode === "connect-4" && <ConnectFourGame key={gameKey} {...gameProps} />}
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
          <Logo />
          <ButtonLink href={exitTo} variant="ghost" size="sm">
            <ArrowLeft className="size-4" aria-hidden="true" /> {user ? "Dashboard" : "Home"}
          </ButtonLink>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
        <p className="font-display text-sm font-black uppercase tracking-wider text-brand-600">Game setup</p>
        <h1 className="mt-1 text-4xl font-black tracking-tight text-ink sm:text-5xl">{set.title}</h1>
        <p className="mt-2 text-lg text-ink-soft">
          {set.grade} · {set.subject} · {plural(set.questions.length, "question")}
        </p>

        <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <section aria-labelledby="pick-mode">
            <h2 id="pick-mode" className="text-2xl font-black text-ink">1. Pick a game mode</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Game mode">
              {GAME_MODES.map((m) => {
                const Icon = m.icon;
                const isLocked = m.tier === "pro" && !isPro;
                const selected = m.id === mode;
                return (
                  <button
                    key={m.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => (isLocked ? openUpgrade(`${m.name} is a Pro game mode.`) : setMode(m.id))}
                    className={cn(
                      "flex items-start gap-3 rounded-2xl bg-white p-4 text-left ring-2 transition hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-300",
                      selected ? "shadow-card ring-brand-500" : "ring-slate-200 hover:ring-slate-300",
                    )}
                  >
                    <span className={cn("grid size-11 shrink-0 place-items-center rounded-xl text-white", ACCENTS[m.accent].solid, isLocked && "opacity-50")}>
                      <Icon className="size-6" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-lg font-black text-ink">{m.name}</span>
                        {isLocked ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-extrabold text-ink-soft">
                            <Lock className="size-3" aria-hidden="true" /> Pro
                          </span>
                        ) : (
                          <TierBadge tier={m.tier} />
                        )}
                      </span>
                      <span className="mt-1 block text-sm text-ink-soft">{m.tagline}</span>
                    </span>
                    {selected && (
                      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-600 text-white">
                        <Check className="size-4" strokeWidth={3} aria-hidden="true" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          <section aria-labelledby="pick-teams" className="flex flex-col gap-5 rounded-3xl bg-white p-6 shadow-card ring-1 ring-slate-200">
            <h2 id="pick-teams" className="text-2xl font-black text-ink">2. Set up teams</h2>
            {fixedTwo ? (
              <p className="rounded-2xl bg-slate-50 px-4 py-3 text-ink-soft">{modeInfo.name} is played by two teams.</p>
            ) : (
              <div className="flex items-center gap-4">
                <Button variant="secondary" size="sm" onClick={() => setTeamCount((c) => Math.max(2, c - 1))} disabled={teams <= 2} aria-label="Fewer teams">
                  <Minus className="size-4" aria-hidden="true" />
                </Button>
                <p className="font-display text-xl font-black text-ink" aria-live="polite">
                  {teams} teams
                </p>
                <Button variant="secondary" size="sm" onClick={() => setTeamCount((c) => Math.min(teamLimit, c + 1))} disabled={teams >= teamLimit} aria-label="More teams">
                  <Plus className="size-4" aria-hidden="true" />
                </Button>
                {!isPro && (
                  <button
                    type="button"
                    onClick={() => openUpgrade(`Free games support up to ${LIMITS.free.teams} teams. Pro supports ${LIMITS.pro.teams}.`)}
                    className="ml-auto text-sm font-bold text-brand-700 underline-offset-2 hover:underline"
                  >
                    Need {LIMITS.pro.teams}?
                  </button>
                )}
              </div>
            )}
            <div className="grid gap-2.5">
              {Array.from({ length: teams }, (_, i) => (
                <label key={i} className="flex items-center gap-3">
                  <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl font-display font-black", teamColor(i).bg, teamColor(i).text)}>
                    {i + 1}
                  </span>
                  <span className="sr-only">Team {i + 1} name</span>
                  <input
                    value={names[i]}
                    maxLength={18}
                    onChange={(e) => setNames((ns) => ns.map((n, j) => (j === i ? e.target.value : n)))}
                    className="h-11 w-full rounded-xl border-2 border-slate-200 px-3 text-base font-semibold text-ink focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100"
                  />
                </label>
              ))}
            </div>
            <Button
              size="lg"
              className="mt-2 w-full"
              onClick={() => (locked ? openUpgrade(`${modeInfo.name} is a Pro game mode.`) : (setGameKey((k) => k + 1), setPlaying(true)))}
            >
              {locked ? <Lock className="size-5" aria-hidden="true" /> : <Play className="size-5 fill-current" aria-hidden="true" />}
              {locked ? "Unlock with Pro" : `Start ${modeInfo.name}`}
            </Button>
            <p className="text-center text-sm text-ink-soft">Tip: press F11 for full screen on the projector.</p>
          </section>
        </div>

        <details className="mt-10 rounded-3xl bg-white p-6 ring-1 ring-slate-200">
          <summary className="cursor-pointer font-display text-lg font-black text-ink">Preview the questions</summary>
          <ol className="mt-4 grid gap-2 sm:grid-cols-2">
            {set.questions.map((q, i) => (
              <li key={q.id} className="flex items-center gap-3 rounded-xl bg-slate-50 px-4 py-3">
                {q.media && <MediaView media={q.media} className="size-14 shrink-0 p-1" rounded="rounded-lg" />}
                <span className="min-w-0">
                  <span className="font-semibold text-ink">
                    {i + 1}. {q.prompt || (q.media ? "Look at the picture!" : "")}
                  </span>
                  <span className="block text-sm text-emerald-700">{q.answer}</span>
                </span>
              </li>
            ))}
          </ol>
        </details>
        {!user && (
          <p className="mt-8 text-center text-ink-soft">
            Want to make your own sets?{" "}
            <Link href="/signup" className="font-bold text-brand-700 underline underline-offset-2">
              Create a free account
            </Link>
          </p>
        )}
      </main>
    </div>
  );
}
