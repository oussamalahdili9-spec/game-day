"use client";

import { motion } from "framer-motion";
import { ArrowLeft, BookOpenText, Check, ClipboardPaste, Crown, FileText, ImagePlus, Layers, Play, Sparkles, Upload } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import type { EditorDraft } from "@/components/dashboard/SetEditorModal";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useUpgrade } from "@/components/upgrade/UpgradeProvider";
import { ACCENT_LIST } from "@/lib/accents";
import { aiConfigured, generateWithAI } from "@/lib/lesson/ai-client";
import { extractLessonText, LESSON_ACCEPT, LessonFileError } from "@/lib/lesson/extract";
import { editorCardsFrom, generateFromSections } from "@/lib/lesson/generate";
import { parseLesson, type LessonSection, type ParsedLesson } from "@/lib/lesson/parse";
import { SAMPLE_LESSONS } from "@/lib/lesson/samples";
import { useSets } from "@/lib/sets";
import type { Plan, PlayableQuestion, QuestionSet } from "@/lib/types";
import { cn, plural, uid } from "@/lib/utils";

type Step = "source" | "review" | "working" | "done";
type Tab = "upload" | "paste" | "sample";

const SUBJECTS = ["English", "Maths", "Science", "General"];
const PER_SECTION = [6, 8, 10, 12, 15, 20];

function guessSubject(text: string): string {
  if (/\b(english|esl|efl|vocabulary|phonics|grammar)\b|tiếng anh/i.test(text)) return "English";
  if (/\b(maths?|mathematics|fractions?|algebra|geometry)\b|toán/i.test(text)) return "Maths";
  if (/\b(science|biology|physics|chemistry)\b|khoa học/i.test(text)) return "Science";
  return "General";
}

function guessGrade(text: string): string {
  const m = text.slice(0, 4000).match(/\b(?:grade|year|class|lớp|primary)\s*(\d{1,2})\b/i);
  return m ? `Grade ${m[1]}` : "";
}

const toQuestion = (q: PlayableQuestion) => ({ id: uid("q"), prompt: q.prompt, answer: q.answer, ...(q.media ? { media: q.media } : {}) });

export function LessonImportModal({
  open,
  onClose,
  plan,
  mode,
  onOpenEditor,
  onAppend,
}: {
  open: boolean;
  onClose: () => void;
  plan: Plan;
  /** create: make new sets. append: add questions to the set being edited. */
  mode: "create" | "append";
  /** Manual mode in create: open these drafts in the editor, one after another. */
  onOpenEditor?: (drafts: EditorDraft[]) => void;
  onAppend?: (items: PlayableQuestion[], message: string) => void;
}) {
  const { saveMany } = useSets();
  const { openUpgrade } = useUpgrade();
  const isPro = plan === "pro";
  const [step, setStep] = useState<Step>("source");
  const [tab, setTab] = useState<Tab>("upload");
  const [reading, setReading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const [sourceName, setSourceName] = useState("");
  const [sourceNote, setSourceNote] = useState<string | undefined>();
  const [parsed, setParsed] = useState<ParsedLesson | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("English");
  const [grade, setGrade] = useState("");
  const [combined, setCombined] = useState(false);
  const [perSection, setPerSection] = useState(10);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [created, setCreated] = useState<QuestionSet[]>([]);
  const [resultNote, setResultNote] = useState("");
  const [aiOn, setAiOn] = useState<boolean | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const ids = useId();

  useEffect(() => {
    if (!open) return;
    setStep("source");
    setError(null);
    setReading(false);
    setParsed(null);
    setCreated([]);
    setProgress(null);
  }, [open]);

  useEffect(() => {
    if (step === "review" && aiOn === null) aiConfigured().then(setAiOn);
  }, [step, aiOn]);

  const applyText = (text: string, name: string, note?: string) => {
    const result = parseLesson(text, name);
    if (!result.sections.length) {
      setError("We couldn't find vocabulary, sentence patterns or questions in that. Try pasting just the part with the words, e.g. “Vocabulary: cat, dog, bird” or “apple – quả táo”.");
      return;
    }
    setParsed(result);
    setSourceName(name);
    setSourceNote(note);
    setSelected(new Set(result.sections.map((s) => s.id)));
    setTitle(result.title);
    setSubject(guessSubject(text));
    setGrade(guessGrade(`${result.title}\n${text}`));
    setCombined(result.sections.length === 1 || mode === "append");
    setError(null);
    setStep("review");
  };

  const readFile = async (file: File | undefined) => {
    if (!file) return;
    setReading(true);
    setError(null);
    try {
      const out = await extractLessonText(file);
      applyText(out.text, out.name, out.note);
    } catch (e) {
      setError(e instanceof LessonFileError ? e.message : "That file couldn't be read. Try another file, or paste the text instead.");
    } finally {
      setReading(false);
    }
  };

  const chosen = (): LessonSection[] => parsed?.sections.filter((s) => selected.has(s.id)) ?? [];
  const many = chosen().length > 1;
  const separate = mode === "create" && many && !combined;

  const toggle = (id: string) =>
    setSelected((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  /* Path 1: generate games. */
  const generate = async () => {
    const sections = chosen();
    if (!sections.length || !parsed) return setError("Tick at least one lesson.");
    if (!isPro) {
      openUpgrade("Generating games from a lesson is a Pro feature. You can still open the words in the editor and add your own pictures.");
      return;
    }
    setError(null);
    setStep("working");
    const local = generateFromSections(sections, { perSection, combined: false, title, allSections: parsed.sections });
    const localById = new Map(local.map((g) => [g.sectionIds[0], g.questions]));
    let engine = "";
    let failed = 0;
    try {
      const ai = await generateWithAI(sections, perSection, title, (done, total) => setProgress({ done, total }));
      if (ai) {
        engine = ai.engine === "openai" ? "OpenAI" : ai.engine === "anthropic" ? "Claude" : "AI";
        failed = ai.failed.length;
        for (const s of sections) {
          const fromAi = ai.bySection.get(s.id);
          // Keep the picture questions (built-in sample pictures) alongside AI's text questions.
          if (fromAi) localById.set(s.id, [...(localById.get(s.id) ?? []).filter((q) => q.media).slice(0, 3), ...fromAi]);
        }
      }
    } catch {
      /* fall back to the built-in generator */
    }

    const perLesson = sections.map((s) => ({ section: s, questions: localById.get(s.id) ?? [] })).filter((p) => p.questions.length);
    if (!perLesson.length) {
      setStep("review");
      setError("Not enough words in the ticked lessons to make questions. Try “Open in editor” instead.");
      return;
    }
    const note = engine
      ? `Written with AI (${engine}) from your lesson.${failed ? ` ${plural(failed, "lesson")} used the built-in generator instead.` : ""}`
      : `${aiOn ? "The AI service didn’t answer, so these were written" : "Written"} by Game Day’s built-in generator, using only your lesson’s own words and sentence patterns.`;

    if (mode === "append") {
      const all = perLesson.flatMap((p) => p.questions);
      onAppend?.(all, `Added ${plural(all.length, "question")} from “${title || sourceName}”. ${note}`);
      return;
    }
    const drafts = combined
      ? [{ title: title.trim() || sourceName, questions: perLesson.flatMap((p) => p.questions) }]
      : perLesson.map((p) => ({ title: p.section.title, questions: p.questions }));
    const saved = saveMany(
      drafts.map((d, i) => ({
        title: d.title,
        subject,
        grade: grade.trim() || "All grades",
        accent: ACCENT_LIST[i % ACCENT_LIST.length],
        questions: d.questions.map(toQuestion),
      })),
    );
    setCreated(saved);
    setResultNote(note);
    setProgress(null);
    setStep("done");
  };

  /* Path 2: manual mode with pictures. */
  const openInEditor = () => {
    const sections = chosen();
    if (!sections.length) return setError("Tick at least one lesson.");
    if (mode === "append") {
      const cards = editorCardsFrom(sections);
      onAppend?.(cards, `Added ${plural(cards.length, "card")} from “${title || sourceName}”. Cards with an orange picture box need a picture.`);
      return;
    }
    const groups = separate ? sections.map((s) => [s]) : [sections];
    const drafts: EditorDraft[] = groups.map((g, i) => ({
      title: separate ? g[0].title : title.trim() || g[0].title,
      subject,
      grade,
      questions: editorCardsFrom(g),
      note:
        (groups.length > 1 ? `Lesson ${i + 1} of ${groups.length}. ` : "") +
        "One card per word. Click an orange box to add a photo, PNG or GIF, or drop pictures onto the list (a file named like the answer goes on its card).",
    }));
    onOpenEditor?.(drafts);
  };

  const counts = (() => {
    const c = chosen();
    return {
      terms: c.reduce((n, s) => n + s.terms.length, 0),
      patterns: c.reduce((n, s) => n + s.patterns.length, 0),
      qa: c.reduce((n, s) => n + s.qa.length, 0),
    };
  })();

  const tabs: Array<{ id: Tab; label: string; short: string; icon: typeof Upload }> = [
    { id: "upload", label: "Upload a file", short: "Upload", icon: Upload },
    { id: "paste", label: "Paste text", short: "Paste", icon: ClipboardPaste },
    { id: "sample", label: "Try a sample", short: "Sample", icon: BookOpenText },
  ];

  return (
    <Modal open={open} onClose={onClose} title={mode === "append" ? "Import from a lesson" : "Create from Lesson / Course"} size="xl">
      {step === "source" && (
        <div className="flex flex-col gap-5">
          <p className="text-ink-soft">
            Upload a lesson plan, a vocabulary list or a whole course outline. We find the lessons or units, their words and sentence patterns, and turn them into games.
          </p>
          <div role="tablist" aria-label="Lesson source" className="grid grid-cols-3 gap-1 rounded-2xl bg-slate-100 p-1.5">
            {tabs.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.id}
                  onClick={() => {
                    setTab(t.id);
                    setError(null);
                  }}
                  className={cn(
                    "relative flex h-11 items-center justify-center gap-2 rounded-xl font-display text-sm font-extrabold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-300 sm:text-base",
                    tab === t.id ? "text-ink" : "text-ink-soft hover:text-ink",
                  )}
                >
                  {tab === t.id && <motion.span layoutId={`lesson-tab-${mode}`} className="absolute inset-0 rounded-xl bg-white shadow-card" />}
                  <Icon className="relative size-4 shrink-0" aria-hidden="true" />
                  <span className="relative truncate sm:hidden">{t.short}</span>
                  <span className="relative hidden truncate sm:inline">{t.label}</span>
                </button>
              );
            })}
          </div>

          {tab === "upload" && (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                readFile(e.dataTransfer.files?.[0]);
              }}
              className={cn(
                "flex flex-col items-center gap-3 rounded-3xl border-2 border-dashed px-6 py-10 text-center transition",
                dragging ? "border-brand-500 bg-brand-50" : "border-slate-300 bg-slate-50",
              )}
            >
              <span className="grid size-14 place-items-center rounded-2xl bg-brand-600 text-white">
                <FileText className="size-7" aria-hidden="true" />
              </span>
              <p className="font-display text-xl font-black text-ink">{reading ? "Reading your file…" : "Drag your lesson file here"}</p>
              <p className="max-w-md text-sm text-ink-soft">PDF, Word (.docx), CSV or text. Course outlines with many units are split into lessons automatically.</p>
              <input
                ref={fileRef}
                id={`${ids}-file`}
                type="file"
                accept={LESSON_ACCEPT}
                className="sr-only"
                onChange={(e) => {
                  readFile(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
              <Button onClick={() => fileRef.current?.click()} loading={reading} data-autofocus>
                Choose a file
              </Button>
            </div>
          )}

          {tab === "paste" && (
            <div className="flex flex-col gap-3">
              <label htmlFor={`${ids}-paste`} className="font-display font-extrabold text-ink">
                Paste a lesson, word list or course outline
              </label>
              <textarea
                id={`${ids}-paste`}
                data-autofocus
                rows={10}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder={"Unit 1: Animals\nVocabulary: cat, dog, elephant, monkey\nWhat's this? – It's a cat.\n\nUnit 2: Food\napple – quả táo\nbanana – quả chuối"}
                className="rounded-xl border-2 border-slate-200 bg-white p-3 text-base text-ink focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100"
              />
              <Button className="self-start" disabled={!pasteText.trim()} onClick={() => applyText(pasteText, "Pasted lesson")}>
                Find lessons and words
              </Button>
            </div>
          )}

          {tab === "sample" && (
            <ul className="grid gap-3 sm:grid-cols-2">
              {SAMPLE_LESSONS.map((s, i) => (
                <li key={s.id}>
                  <button
                    type="button"
                    data-autofocus={i === 0 ? true : undefined}
                    onClick={() => applyText(s.text, s.name)}
                    className="flex h-full w-full flex-col gap-1 rounded-2xl bg-white p-5 text-left ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:shadow-card hover:ring-brand-300 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-300"
                  >
                    <span className="font-display text-lg font-black text-ink">{s.name}</span>
                    <span className="text-sm text-ink-soft">{s.detail}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {error && (
            <p role="alert" className="rounded-xl bg-coral-50 px-4 py-3 font-semibold text-coral-700">
              {error}
            </p>
          )}
        </div>
      )}

      {step === "review" && parsed && (
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => setStep("source")} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-bold text-ink-soft hover:bg-slate-100 hover:text-ink">
              <ArrowLeft className="size-4" aria-hidden="true" /> Start over
            </button>
            <p className="text-sm text-ink-soft">
              From <span className="font-semibold text-ink">{sourceName}</span>: {plural(parsed.counts.sections, parsed.kind === "course" ? "lesson" : "section")}, {plural(parsed.counts.terms, "word")}, {plural(parsed.counts.patterns, "sentence pattern")}
              {parsed.counts.qa ? `, ${plural(parsed.counts.qa, "question")}` : ""}.
              {sourceNote ? ` ${sourceNote}` : ""}
            </p>
          </div>

          {mode === "create" && (
            <div className="grid gap-3 sm:grid-cols-[2fr_1fr_1fr]">
              <label className="flex flex-col gap-1.5">
                <span className="font-display font-extrabold text-ink">{many && !combined ? "Course name" : "Set title"}</span>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="h-11 rounded-xl border-2 border-slate-200 px-3 text-base text-ink focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="font-display font-extrabold text-ink">Subject</span>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="h-11 rounded-xl border-2 border-slate-200 bg-white px-3 text-base text-ink focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100"
                >
                  {SUBJECTS.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="font-display font-extrabold text-ink">Grade</span>
                <input
                  value={grade}
                  onChange={(e) => setGrade(e.target.value)}
                  placeholder="e.g. Grade 4"
                  className="h-11 rounded-xl border-2 border-slate-200 px-3 text-base text-ink focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100"
                />
              </label>
            </div>
          )}

          <div>
            <div className="mb-2 flex items-center justify-between gap-3">
              <h3 className="font-display text-lg font-black text-ink">
                {parsed.kind === "course" ? "Lessons found" : "What we found"} <span className="text-ink-soft">({selected.size} ticked)</span>
              </h3>
              {parsed.sections.length > 1 && (
                <div className="flex gap-1 text-sm font-bold">
                  <button type="button" className="rounded-lg px-2 py-1 text-brand-700 hover:bg-brand-50" onClick={() => setSelected(new Set(parsed.sections.map((s) => s.id)))}>
                    All
                  </button>
                  <button type="button" className="rounded-lg px-2 py-1 text-ink-soft hover:bg-slate-100" onClick={() => setSelected(new Set())}>
                    None
                  </button>
                </div>
              )}
            </div>
            <ul className="flex max-h-[34vh] flex-col gap-2 overflow-y-auto pr-1">
              {parsed.sections.map((s) => {
                const on = selected.has(s.id);
                const words = s.terms.map((t) => t.term);
                return (
                  <li key={s.id}>
                    <label
                      className={cn(
                        "flex cursor-pointer items-start gap-3 rounded-2xl p-3 ring-1 transition",
                        on ? "bg-brand-50/60 ring-brand-200" : "bg-white ring-slate-200 hover:bg-slate-50",
                      )}
                    >
                      <input type="checkbox" checked={on} onChange={() => toggle(s.id)} className="mt-1 size-5 shrink-0 accent-[var(--color-brand-600)]" />
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="font-bold text-ink">{s.title}</span>
                          {s.terms.length > 0 && <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-extrabold text-emerald-800">{plural(s.terms.length, "word")}</span>}
                          {s.patterns.length > 0 && <span className="rounded-full bg-sky-100 px-2 py-0.5 text-xs font-extrabold text-sky-800">{plural(s.patterns.length, "pattern")}</span>}
                          {s.qa.length > 0 && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-extrabold text-amber-800">{plural(s.qa.length, "question")}</span>}
                        </span>
                        {words.length > 0 && <span className="mt-0.5 block truncate text-sm text-ink-soft">{words.slice(0, 14).join(", ")}{words.length > 14 ? "…" : ""}</span>}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="flex flex-wrap items-end gap-4">
            {mode === "create" && many && (
              <fieldset className="flex flex-col gap-1.5">
                <legend className="mb-1.5 font-display font-extrabold text-ink">Save as</legend>
                <div className="flex gap-1 rounded-xl bg-slate-100 p-1">
                  {[
                    { v: false, label: `One set per lesson (${selected.size})` },
                    { v: true, label: "One combined set" },
                  ].map((o) => (
                    <button
                      key={String(o.v)}
                      type="button"
                      aria-pressed={combined === o.v}
                      onClick={() => setCombined(o.v)}
                      className={cn("h-10 rounded-lg px-3 text-sm font-bold", combined === o.v ? "bg-white text-ink shadow-card" : "text-ink-soft hover:text-ink")}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
              </fieldset>
            )}
            <label className="flex flex-col gap-1.5">
              <span className="font-display font-extrabold text-ink">Questions per lesson</span>
              <select
                value={perSection}
                onChange={(e) => setPerSection(Number(e.target.value))}
                className="h-11 rounded-xl border-2 border-slate-200 bg-white px-3 text-base text-ink focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100"
              >
                {PER_SECTION.map((n) => (
                  <option key={n} value={n}>
                    Up to {n}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <button
              type="button"
              onClick={generate}
              disabled={!selected.size}
              className="group flex flex-col gap-2 rounded-3xl bg-brand-600 p-5 text-left text-white shadow-[0_6px_0_var(--color-brand-800)] transition hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-300 disabled:opacity-50"
            >
              <span className="flex items-center gap-2 font-display text-xl font-black">
                <Sparkles className="size-6" aria-hidden="true" /> Generate games
                {!isPro && <Crown className="ml-auto size-5 text-amber-300" aria-label="Pro feature" />}
              </span>
              <span className="text-brand-100">
                Questions are written for you from {counts.terms ? `${plural(counts.terms, "word")}` : "the lesson"}
                {counts.patterns ? ` and ${plural(counts.patterns, "pattern")}` : ""}. {mode === "append" ? "Added to this set." : separate ? `Saves ${plural(selected.size, "set")}, ready to play.` : "Saves a set, ready to play."}
              </span>
              <span className="text-xs font-semibold text-brand-200">{aiOn ? "AI is switched on." : "Uses the built-in generator (AI can be switched on later)."}</span>
            </button>
            <button
              type="button"
              onClick={openInEditor}
              disabled={!selected.size}
              className="flex flex-col gap-2 rounded-3xl bg-white p-5 text-left ring-2 ring-slate-200 transition hover:-translate-y-0.5 hover:ring-brand-300 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-300 disabled:opacity-50"
            >
              <span className="flex items-center gap-2 font-display text-xl font-black text-ink">
                <ImagePlus className="size-6 text-brand-600" aria-hidden="true" /> {mode === "append" ? "Add word cards" : "Open in editor"}
              </span>
              <span className="text-ink-soft">
                One card per word, ready for your own photos, PNGs and GIFs. Edit, add or remove anything{mode === "append" ? "." : " before saving."}
                {separate ? ` Opens ${plural(selected.size, "lesson")} one after another.` : ""}
              </span>
            </button>
          </div>

          {error && (
            <p role="alert" className="rounded-xl bg-coral-50 px-4 py-3 font-semibold text-coral-700">
              {error}
            </p>
          )}
        </div>
      )}

      {step === "working" && (
        <div className="flex flex-col items-center gap-4 py-14 text-center" aria-live="polite">
          <span className="size-12 animate-spin rounded-full border-4 border-brand-200 border-t-brand-600" aria-hidden="true" />
          <p className="font-display text-2xl font-black text-ink">Writing your questions…</p>
          {progress && progress.total > 0 && (
            <p className="text-ink-soft">
              {progress.done} of {plural(progress.total, "lesson")} done
            </p>
          )}
        </div>
      )}

      {step === "done" && (
        <div className="flex flex-col gap-5">
          <div className="flex items-center gap-3">
            <span className="grid size-12 place-items-center rounded-2xl bg-emerald-500 text-white">
              <Check className="size-7" strokeWidth={3} aria-hidden="true" />
            </span>
            <div>
              <p className="font-display text-2xl font-black text-ink">
                {created.length === 1 ? "Your set is ready" : `${created.length} sets are ready`}
              </p>
              <p className="text-sm text-ink-soft">{resultNote}</p>
            </div>
          </div>
          <ul className="flex max-h-[46vh] flex-col gap-2 overflow-y-auto pr-1">
            {created.map((s) => (
              <li key={s.id} className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-200">
                <Layers className="size-5 shrink-0 text-brand-600" aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold text-ink">{s.title}</span>
                  <span className="text-sm text-ink-soft">
                    {plural(s.questions.length, "question")}
                    {s.questions.some((q) => q.media) ? ` · ${plural(s.questions.filter((q) => q.media).length, "picture")}` : ""}
                  </span>
                </span>
                <ButtonLink href={`/play/${s.id}`} size="sm">
                  <Play className="size-4 fill-current" aria-hidden="true" /> Play
                </ButtonLink>
              </li>
            ))}
          </ul>
          <p className="text-sm text-ink-soft">Every set is in My Question Sets, where you can edit questions and add pictures.</p>
          <div className="flex justify-end">
            <Button onClick={onClose} data-autofocus>
              Done
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
