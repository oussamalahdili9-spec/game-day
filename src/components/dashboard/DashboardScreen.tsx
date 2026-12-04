"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpen,
  Calculator,
  Check,
  ChevronDown,
  Crown,
  FileUp,
  FlaskConical,
  Images,
  Globe2,
  Languages,
  Lock,
  LogOut,
  Pencil,
  Play,
  Plus,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ModeInfoModal } from "@/components/game/ModeInfoModal";
import { LessonImportModal } from "@/components/lesson/LessonImportModal";
import { PlanBadge, TierBadge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Logo } from "@/components/ui/Logo";
import { Modal } from "@/components/ui/Modal";
import { useUpgrade } from "@/components/upgrade/UpgradeProvider";
import { hasPro } from "@/lib/access";
import { ACCENTS } from "@/lib/accents";
import { useAuth } from "@/lib/auth";
import { FREE_LAUNCH, LIMITS } from "@/lib/config";
import { GAME_MODES } from "@/lib/modes";
import { useSets } from "@/lib/sets";
import type { GameMode, QuestionSet } from "@/lib/types";
import { cn, formatDate, plural } from "@/lib/utils";
import { type EditorDraft, SetEditorModal } from "./SetEditorModal";

const SUBJECT_ICON: Record<string, typeof BookOpen> = {
  English: Languages,
  Maths: Calculator,
  Science: FlaskConical,
  General: Globe2,
};

function greeting(): string {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

export function DashboardScreen() {
  const router = useRouter();
  const { user, ready, logout } = useAuth();
  const { sets, ready: setsReady, deleteSet, error: setsError } = useSets();
  const { openUpgrade } = useUpgrade();

  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<QuestionSet | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  /** Lessons imported in Manual mode, opened in the editor one after another. */
  const [drafts, setDrafts] = useState<EditorDraft[]>([]);
  const [deleting, setDeleting] = useState<QuestionSet | null>(null);
  const [modeInfo, setModeInfo] = useState<GameMode | null>(null);
  const [pickFor, setPickFor] = useState<GameMode | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const loggingOut = useRef(false);

  useEffect(() => {
    if (ready && !user && !loggingOut.current) router.replace("/login?next=/dashboard");
  }, [ready, user, router]);

  useEffect(() => {
    if (!menuOpen) return;
    const close = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [menuOpen]);

  if (!ready || !user || !setsReady) {
    return (
      <div className="grid min-h-screen place-items-center" aria-busy="true">
        <span className="size-10 animate-spin rounded-full border-4 border-brand-200 border-t-brand-600" aria-label="Loading" />
      </div>
    );
  }

  const isPro = hasPro(user.plan);
  const plan = isPro ? "pro" : "free";
  const limit = LIMITS.free.questionSets;
  const atLimit = !isPro && sets.length >= limit;
  const firstName = user.name.split(" ")[0];

  const newSet = () => {
    if (atLimit) {
      openUpgrade(`Free accounts can save up to ${limit} question sets. Pro gives you unlimited sets.`);
      return;
    }
    setEditing(null);
    setDrafts([]);
    setEditorOpen(true);
  };

  const openImport = () => {
    if (atLimit) {
      openUpgrade(`Free accounts can save up to ${limit} question sets. Pro gives you unlimited sets.`);
      return;
    }
    setImportOpen(true);
  };

  const openDrafts = (list: EditorDraft[]) => {
    if (!isPro && sets.length + list.length > limit) {
      openUpgrade(`That would make ${list.length} new sets, and free accounts can save up to ${limit}. Choose “One combined set”, or go Pro for unlimited sets.`);
      return;
    }
    setImportOpen(false);
    setEditing(null);
    setDrafts(list);
    setEditorOpen(true);
  };

  const closeEditor = () => {
    setEditorOpen(false);
    setDrafts([]);
  };

  const onModeClick = (mode: GameMode) => {
    if (mode.tier === "pro" && !isPro) openUpgrade(`${mode.name} is a Pro game mode.`);
    else setModeInfo(mode);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-lg">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center gap-4 px-5 sm:px-8">
          <Logo href="/" />
          <nav aria-label="Dashboard" className="ml-6 hidden gap-1 md:flex">
            <a href="#sets" className="rounded-xl px-3 py-2 font-display font-bold text-ink hover:bg-slate-100">
              My Question Sets
            </a>
            <a href="#modes" className="rounded-xl px-3 py-2 font-display font-bold text-ink-soft hover:bg-slate-100 hover:text-ink">
              Game Modes
            </a>
            <Link href="/#library" className="rounded-xl px-3 py-2 font-display font-bold text-ink-soft hover:bg-slate-100 hover:text-ink">
              Library
            </Link>
          </nav>
          <div className="ml-auto flex items-center gap-3">
            <span className="hidden sm:block">
              <PlanBadge plan={plan} />
            </span>
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                className="flex items-center gap-2 rounded-2xl p-1 pr-2 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-300"
              >
                <span className="grid size-10 place-items-center rounded-xl bg-brand-100 font-display font-black text-brand-700">
                  {user.name
                    .split(" ")
                    .map((p) => p[0])
                    .slice(0, 2)
                    .join("")
                    .toUpperCase()}
                </span>
                <ChevronDown className="size-4 text-ink-soft" aria-hidden="true" />
                <span className="sr-only">Account menu</span>
              </button>
              <AnimatePresence>
                {menuOpen && (
                  <motion.div
                    role="menu"
                    initial={{ opacity: 0, y: -6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="absolute right-0 top-14 w-64 rounded-2xl bg-white p-2 shadow-lift ring-1 ring-slate-200"
                  >
                    <div className="px-3 py-2">
                      <p className="font-display font-black text-ink">{user.name}</p>
                      <p className="truncate text-sm text-ink-soft">{user.email}</p>
                    </div>
                    {!isPro && (
                      <button
                        role="menuitem"
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          openUpgrade();
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left font-semibold text-brand-700 hover:bg-brand-50"
                      >
                        <Crown className="size-4" aria-hidden="true" /> Upgrade to Pro
                      </button>
                    )}
                    <button
                      role="menuitem"
                      type="button"
                      onClick={() => {
                        loggingOut.current = true;
                        router.push("/");
                        logout();
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left font-semibold text-ink hover:bg-slate-100"
                    >
                      <LogOut className="size-4" aria-hidden="true" /> Log out
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
        {user.isGuest && (
          <p className="mb-6 rounded-2xl bg-amber-50 px-5 py-3 font-semibold text-amber-900 ring-1 ring-amber-200">
            You&apos;re exploring as a guest. Your sets are saved in this browser only.{" "}
            <Link href="/signup" className="underline underline-offset-2">
              Create a free account
            </Link>{" "}
            to keep them.
          </p>
        )}

        {setsError && (
          <p role="alert" className="mb-6 rounded-2xl bg-coral-50 px-5 py-3 font-semibold text-coral-700 ring-1 ring-coral-100">
            {setsError}
          </p>
        )}

        <section className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <div>
            <h1 className="text-4xl font-black tracking-tight text-ink sm:text-5xl">
              {greeting()}, {firstName}
            </h1>
            <p className="mt-2 text-lg text-ink-soft">Pick a question set and play it in any mode.</p>
          </div>
          <div className={cn("flex flex-col gap-4 rounded-3xl p-6", isPro ? "bg-brand-600 text-white" : "bg-white ring-1 ring-slate-200")}>
            <div className="flex items-center justify-between gap-3">
              <PlanBadge plan={plan} inverted={isPro} />
              {!isPro && (
                <Button size="sm" onClick={() => openUpgrade()}>
                  <Crown className="size-4" aria-hidden="true" /> Upgrade
                </Button>
              )}
            </div>
            {isPro ? (
              <p className="text-brand-100">
                {FREE_LAUNCH && user.plan !== "pro"
                  ? "Launch offer: every Pro feature is free for now. All game modes, unlimited sets and the AI Question Generator are unlocked."
                  : "All game modes, unlimited sets and the AI Question Generator are unlocked."}
              </p>
            ) : (
              <div>
                <div className="flex justify-between text-sm font-semibold text-ink-soft">
                  <span>Question sets</span>
                  <span>
                    {sets.length} of {limit} used
                  </span>
                </div>
                <div className="mt-2 h-3 overflow-hidden rounded-full bg-slate-100">
                  <motion.div
                    className={cn("h-full rounded-full", atLimit ? "bg-coral-500" : "bg-emerald-500")}
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(100, (sets.length / limit) * 100)}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </section>

        <section id="sets" className="mt-14 scroll-mt-24" aria-labelledby="sets-title">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 id="sets-title" className="text-3xl font-black text-ink">My Question Sets</h2>
            <div className="flex flex-wrap gap-2.5">
              <Button variant="secondary" onClick={openImport}>
                <FileUp className="size-5" aria-hidden="true" /> Create from Lesson / Course
              </Button>
              <Button onClick={newSet}>
                <Plus className="size-5" aria-hidden="true" /> New Set
              </Button>
            </div>
          </div>

          {sets.length === 0 ? (
            <div className="mt-6 flex flex-col items-center gap-4 rounded-3xl border-2 border-dashed border-slate-300 bg-white px-6 py-14 text-center">
              <BookOpen className="size-12 text-brand-500" aria-hidden="true" />
              <p className="text-xl font-black text-ink">No question sets yet</p>
              <p className="max-w-md text-ink-soft">Create your first set, upload a lesson or course outline, or open one from the library.</p>
              <div className="flex flex-wrap justify-center gap-3">
                <Button onClick={newSet}>
                  <Plus className="size-5" aria-hidden="true" /> New Set
                </Button>
                <Button variant="secondary" onClick={openImport}>
                  <FileUp className="size-5" aria-hidden="true" /> Create from Lesson / Course
                </Button>
                <ButtonLink href="/#library" variant="secondary">
                  Browse the library
                </ButtonLink>
              </div>
            </div>
          ) : (
            <motion.ul layout className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <AnimatePresence>
                {sets.map((set) => {
                  const a = ACCENTS[set.accent];
                  const Icon = SUBJECT_ICON[set.subject] ?? BookOpen;
                  return (
                    <motion.li
                      layout
                      key={set.id}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      className="flex flex-col overflow-hidden rounded-3xl bg-white shadow-card ring-1 ring-slate-200/70"
                    >
                      <div className={cn("flex items-center gap-3 px-5 py-4", a.soft)}>
                        <span className={cn("grid size-11 place-items-center rounded-xl text-white", a.solid)}>
                          <Icon className="size-6" aria-hidden="true" />
                        </span>
                        <span className={cn("font-display text-sm font-black", a.text)}>
                          {set.subject} · {set.grade}
                        </span>
                      </div>
                      <div className="flex flex-1 flex-col gap-1 px-5 pt-4">
                        <h3 className="text-lg font-black leading-snug text-ink">{set.title}</h3>
                        <p className="flex flex-wrap items-center gap-x-1.5 text-sm text-ink-soft">
                          {plural(set.questions.length, "question")}
                          {set.questions.some((q) => q.media) && (
                            <span className="inline-flex items-center gap-1 font-semibold text-brand-700">
                              · <Images className="size-3.5" aria-hidden="true" /> {plural(set.questions.filter((q) => q.media).length, "picture")}
                            </span>
                          )}
                          <span>· Updated {formatDate(set.updatedAt)}</span>
                        </p>
                      </div>
                      <div className="flex items-center gap-2 p-5">
                        <ButtonLink href={`/play/${set.id}`} size="sm" className="flex-1">
                          <Play className="size-4 fill-current" aria-hidden="true" /> Play
                        </ButtonLink>
                        <Button
                          variant="secondary"
                          size="sm"
                          aria-label={`Edit ${set.title}`}
                          onClick={() => {
                            setEditing(set);
                            setDrafts([]);
                            setEditorOpen(true);
                          }}
                        >
                          <Pencil className="size-4" aria-hidden="true" />
                        </Button>
                        <Button variant="secondary" size="sm" aria-label={`Delete ${set.title}`} onClick={() => setDeleting(set)}>
                          <Trash2 className="size-4" aria-hidden="true" />
                        </Button>
                      </div>
                    </motion.li>
                  );
                })}
                <motion.li layout key="new">
                  <button
                    type="button"
                    onClick={newSet}
                    className="flex h-full min-h-[220px] w-full flex-col items-center justify-center gap-3 rounded-3xl border-2 border-dashed border-slate-300 bg-white/60 text-ink-soft transition hover:border-brand-400 hover:text-brand-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-300"
                  >
                    <span className="grid size-12 place-items-center rounded-2xl bg-slate-100">
                      {atLimit ? <Lock className="size-6" aria-hidden="true" /> : <Plus className="size-6" aria-hidden="true" />}
                    </span>
                    <span className="font-display text-lg font-black">{atLimit ? "Unlock unlimited sets" : "New Set"}</span>
                  </button>
                </motion.li>
              </AnimatePresence>
            </motion.ul>
          )}
        </section>

        <section id="modes" className="mt-16 scroll-mt-24" aria-labelledby="modes-title">
          <h2 id="modes-title" className="text-3xl font-black text-ink">Game Modes</h2>
          <p className="mt-2 text-ink-soft">Every set works in every mode.</p>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {GAME_MODES.map((m) => {
              const Icon = m.icon;
              const locked = m.tier === "pro" && !isPro;
              return (
                <li key={m.id}>
                  <button
                    type="button"
                    onClick={() => onModeClick(m)}
                    className={cn(
                      "flex w-full items-center gap-4 rounded-2xl bg-white p-4 text-left ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:shadow-card focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-300",
                      locked && "bg-slate-50",
                    )}
                  >
                    <span className={cn("grid size-12 shrink-0 place-items-center rounded-xl text-white", ACCENTS[m.accent].solid, locked && "opacity-45 grayscale")}>
                      <Icon className="size-6" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={cn("block font-display text-lg font-black", locked ? "text-ink-soft" : "text-ink")}>{m.name}</span>
                      <span className="mt-0.5 flex items-center gap-1.5 text-sm font-semibold text-ink-soft">
                        {locked ? (
                          <>
                            <Lock className="size-3.5" aria-hidden="true" /> Pro mode, tap to unlock
                          </>
                        ) : (
                          <>
                            <Check className="size-3.5 text-emerald-500" strokeWidth={3} aria-hidden="true" /> Included in your plan
                          </>
                        )}
                      </span>
                    </span>
                    <TierBadge tier={m.tier} />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      </main>

      <SetEditorModal
        open={editorOpen}
        onClose={closeEditor}
        editing={editing}
        draft={drafts[0] ?? null}
        plan={plan}
        onSaved={drafts.length > 1 ? () => setDrafts((d) => d.slice(1)) : undefined}
        saveLabel={drafts.length > 1 ? `Save and open next (${drafts.length - 1} left)` : undefined}
      />
      <LessonImportModal open={importOpen} onClose={() => setImportOpen(false)} plan={plan} mode="create" onOpenEditor={openDrafts} />

      <Modal open={!!deleting} onClose={() => setDeleting(null)} title="Delete this set?" size="sm">
        <p className="text-ink-soft">
          <strong className="text-ink">{deleting?.title}</strong> and its {plural(deleting?.questions.length ?? 0, "question")} will be removed. This can&apos;t be undone.
        </p>
        <div className="mt-6 flex justify-end gap-2.5">
          <Button variant="secondary" onClick={() => setDeleting(null)} data-autofocus>
            Keep it
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              if (deleting) deleteSet(deleting.id);
              setDeleting(null);
            }}
          >
            Delete set
          </Button>
        </div>
      </Modal>

      <ModeInfoModal
        mode={modeInfo}
        onClose={() => setModeInfo(null)}
        userPlan={plan}
        onPrimary={() => {
          setPickFor(modeInfo);
          setModeInfo(null);
        }}
      />

      <Modal open={!!pickFor} onClose={() => setPickFor(null)} title={`Play ${pickFor?.name ?? ""} with…`} size="md">
        {sets.length ? (
          <ul className="flex flex-col gap-2">
            {sets.map((s) => (
              <li key={s.id}>
                <Link
                  href={`/play/${s.id}?mode=${pickFor?.id ?? "tile-grid"}`}
                  className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-200 transition hover:bg-brand-50 hover:ring-brand-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-300"
                >
                  <span className={cn("size-3 rounded-full", ACCENTS[s.accent].solid)} aria-hidden="true" />
                  <span className="flex-1 font-bold text-ink">{s.title}</span>
                  <span className="text-sm text-ink-soft">{plural(s.questions.length, "question")}</span>
                  <Play className="size-4 fill-brand-600 text-brand-600" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex flex-col items-start gap-3">
            <p className="text-ink-soft">You don&apos;t have any question sets yet.</p>
            <Button
              onClick={() => {
                setPickFor(null);
                newSet();
              }}
            >
              <Plus className="size-4" aria-hidden="true" /> Create one
            </Button>
          </div>
        )}
      </Modal>
    </div>
  );
}
