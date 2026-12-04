"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ClipboardPaste, Crown, FileUp, Images, Plus, Trash2, WandSparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { LessonImportModal } from "@/components/lesson/LessonImportModal";
import { mediaFromFile, MediaPickerModal } from "@/components/media/MediaPickerModal";
import { MediaSlot } from "@/components/media/MediaSlot";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useUpgrade } from "@/components/upgrade/UpgradeProvider";
import { ACCENT_LIST, ACCENTS } from "@/lib/accents";
import { generateQuestions } from "@/lib/ai";
import { normalizeKey } from "@/lib/lesson/parse";
import { ACCEPT_ATTR, answerFromFilename, isImageFile } from "@/lib/media/process";
import { useSets } from "@/lib/sets";
import type { Accent, Plan, PlayableQuestion, Question, QuestionMedia, QuestionSet } from "@/lib/types";
import { cn, parseQuestionLines, plural, uid } from "@/lib/utils";

const SUBJECTS = ["English", "Maths", "Science", "General"];
const blankQuestion = (): Question => ({ id: uid("q"), prompt: "", answer: "" });
const toQuestion = (q: PlayableQuestion): Question => ({ id: uid("q"), prompt: q.prompt, answer: q.answer, ...(q.media ? { media: q.media } : {}) });

/** A new set prepared elsewhere (e.g. imported from a lesson) and opened for editing. */
export interface EditorDraft {
  title?: string;
  subject?: string;
  grade?: string;
  questions: PlayableQuestion[];
  note?: string;
}

const isComplete = (q: Question) => !!(q.prompt.trim() || q.media) && !!q.answer.trim();
const hasContent = (q: Question) => !!(q.prompt.trim() || q.answer.trim() || q.media);

export function SetEditorModal({
  open,
  onClose,
  editing,
  draft = null,
  plan,
  onSaved,
  saveLabel,
}: {
  open: boolean;
  onClose: () => void;
  editing: QuestionSet | null;
  draft?: EditorDraft | null;
  plan: Plan;
  /** Called instead of onClose after saving (e.g. to open the next imported lesson). */
  onSaved?: () => void;
  saveLabel?: string;
}) {
  const { saveSet } = useSets();
  const { openUpgrade } = useUpgrade();
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("English");
  const [grade, setGrade] = useState("");
  const [accent, setAccent] = useState<Accent>("brand");
  const [questions, setQuestions] = useState<Question[]>([blankQuestion()]);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pickerFor, setPickerFor] = useState<string | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [dropping, setDropping] = useState(false);
  const bulkRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    if (!open) return;
    setTitle(editing?.title ?? draft?.title ?? "");
    setSubject(editing?.subject ?? draft?.subject ?? "English");
    setGrade(editing?.grade ?? draft?.grade ?? "");
    setAccent(editing?.accent ?? "brand");
    setQuestions(
      editing?.questions.length
        ? editing.questions.map((q) => ({ ...q }))
        : draft?.questions.length
          ? draft.questions.map(toQuestion)
          : [blankQuestion(), blankQuestion(), blankQuestion()],
    );
    setPasteOpen(false);
    setPasteText("");
    setNote(draft?.note ?? null);
    setError(null);
  }, [open, editing, draft]);

  const updateQ = (id: string, patch: Partial<Question>) => setQuestions((qs) => qs.map((q) => (q.id === id ? { ...q, ...patch } : q)));
  const complete = questions.filter(isComplete);
  const needPicture = questions.filter((q) => !q.prompt.trim() && !q.media && q.answer.trim()).length;
  const pictures = questions.filter((q) => q.media).length;

  const append = (items: Question[]) => {
    setQuestions((qs) => [...qs.filter(hasContent), ...items]);
    requestAnimationFrame(() => listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" }));
  };

  const addPasted = () => {
    const parsed = parseQuestionLines(pasteText);
    if (!parsed.length) {
      setNote("No questions found. Put one per line as: question | answer");
      return;
    }
    append(parsed.map((p) => ({ id: uid("q"), ...p })));
    setPasteText("");
    setPasteOpen(false);
    setNote(`Added ${plural(parsed.length, "question")}.`);
  };

  const generate = async () => {
    if (plan !== "pro") {
      openUpgrade("The AI Question Generator is a Pro feature.");
      return;
    }
    setGenerating(true);
    const made = await generateQuestions(subject, 6);
    append(made.map((p) => ({ id: uid("q"), ...p })));
    setGenerating(false);
    setNote(`Generated ${made.length} ${subject} questions. Edit any you'd like to change.`);
  };

  /** Many pictures at once: each one fills a card whose answer matches its file name, or makes a new card. */
  const addPictures = async (files: File[]) => {
    const images = files.filter(isImageFile);
    if (!images.length) {
      setError("Those files aren't pictures. Use PNG, JPG, WebP or GIF.");
      return;
    }
    setBulkBusy(true);
    setError(null);
    let matched = 0;
    let created = 0;
    const failed: string[] = [];
    const current = [...questions];
    const fresh: Question[] = [];
    for (const file of images) {
      try {
        const { media } = await mediaFromFile(file);
        const name = answerFromFilename(file.name);
        const key = normalizeKey(name);
        const target = current.find((q) => !q.media && q.answer.trim() && normalizeKey(q.answer) === key);
        if (target) {
          target.media = media;
          matched++;
        } else {
          fresh.push({ id: uid("q"), prompt: "What is this?", answer: name, media });
          created++;
        }
      } catch {
        failed.push(file.name);
      }
    }
    setQuestions([...current.map((q) => ({ ...q })).filter(hasContent), ...fresh]);
    setBulkBusy(false);
    const parts = [matched && `matched ${plural(matched, "picture")} to cards by file name`, created && `made ${plural(created, "new picture card")}`].filter(Boolean);
    setNote(parts.length ? `Done: ${parts.join(" and ")}.` : null);
    if (failed.length) setError(`Couldn't use: ${failed.join(", ")}`);
  };

  const pickFor = questions.find((q) => q.id === pickerFor);

  const save = () => {
    if (!title.trim()) return setError("Give your set a title.");
    if (!complete.length) return setError("Add at least one question (or picture) with an answer.");
    saveSet({
      id: editing?.id,
      title: title.trim(),
      subject,
      grade: grade.trim() || "All grades",
      accent,
      questions: complete.map((q) => ({ ...q, prompt: q.prompt.trim(), answer: q.answer.trim() })),
    });
    if (onSaved) onSaved();
    else onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={editing ? "Edit question set" : "New question set"} size="xl">
      <div className="flex flex-col gap-6">
        <div className="grid gap-4 sm:grid-cols-[2fr_1fr_1fr]">
          <label className="flex flex-col gap-1.5">
            <span className="font-display font-extrabold text-ink">Title</span>
            <input
              data-autofocus
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setError(null);
              }}
              placeholder="e.g. Grade 6 Maths: Fractions"
              className="h-12 rounded-xl border-2 border-slate-200 px-4 text-base text-ink focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="font-display font-extrabold text-ink">Subject</span>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="h-12 rounded-xl border-2 border-slate-200 bg-white px-3 text-base text-ink focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100"
            >
              {(SUBJECTS.includes(subject) ? SUBJECTS : [...SUBJECTS, subject]).map((s) => (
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
              className="h-12 rounded-xl border-2 border-slate-200 px-4 text-base text-ink focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100"
            />
          </label>
        </div>

        <fieldset className="flex flex-wrap items-center gap-3">
          <legend className="sr-only">Card colour</legend>
          <span className="font-display font-extrabold text-ink">Colour</span>
          {ACCENT_LIST.map((a) => (
            <button
              key={a}
              type="button"
              onClick={() => setAccent(a)}
              aria-label={`${a} colour`}
              aria-pressed={accent === a}
              className={cn(
                "size-9 rounded-full ring-offset-2 transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-300",
                ACCENTS[a].solid,
                accent === a && "ring-4 ring-ink",
              )}
            />
          ))}
        </fieldset>

        <div className="flex flex-wrap items-center gap-2.5">
          <h3 className="mr-auto text-xl font-black text-ink">
            Questions <span className="text-ink-soft">({complete.length} ready{pictures ? `, ${plural(pictures, "picture")}` : ""})</span>
          </h3>
          <Button variant="secondary" size="sm" onClick={() => bulkRef.current?.click()} loading={bulkBusy}>
            {!bulkBusy && <Images className="size-4" aria-hidden="true" />} Add pictures
          </Button>
          <input
            ref={bulkRef}
            type="file"
            accept={ACCEPT_ATTR}
            multiple
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(e) => {
              addPictures([...(e.target.files ?? [])]);
              e.target.value = "";
            }}
          />
          <Button variant="secondary" size="sm" onClick={() => setImportOpen(true)}>
            <FileUp className="size-4" aria-hidden="true" /> Import from lesson
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setPasteOpen((o) => !o)} aria-expanded={pasteOpen}>
            <ClipboardPaste className="size-4" aria-hidden="true" /> Paste a list
          </Button>
          <Button variant={plan === "pro" ? "primary" : "secondary"} size="sm" onClick={generate} loading={generating}>
            {!generating && <WandSparkles className="size-4" aria-hidden="true" />}
            Generate with AI
            {plan !== "pro" && <Crown className="size-4 text-brand-600" aria-label="Pro feature" />}
          </Button>
        </div>

        <AnimatePresence initial={false}>
          {pasteOpen && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <div className="flex flex-col gap-3 rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200">
                <label htmlFor="paste-box" className="font-semibold text-ink">
                  One question per line, then a | and the answer
                </label>
                <textarea
                  id="paste-box"
                  value={pasteText}
                  onChange={(e) => setPasteText(e.target.value)}
                  rows={5}
                  placeholder={"What is 7 x 8? | 56\nPast tense of swim? | swam"}
                  className="rounded-xl border-2 border-slate-200 bg-white p-3 font-mono text-sm text-ink focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100"
                />
                <Button size="sm" onClick={addPasted} className="self-start">
                  Add these questions
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        {note && <p className="-mt-2 text-sm font-semibold text-emerald-700" aria-live="polite">{note}</p>}

        <div
          className={cn("relative -mt-2 rounded-2xl transition", dropping && "ring-4 ring-brand-300")}
          onDragOver={(e) => {
            if ([...e.dataTransfer.items].some((i) => i.kind === "file")) {
              e.preventDefault();
              setDropping(true);
            }
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node)) setDropping(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            setDropping(false);
            addPictures([...(e.dataTransfer.files ?? [])]);
          }}
        >
          <p className="mb-2 text-sm text-ink-soft">
            Tip: drop pictures here. A picture named <span className="font-semibold text-ink">elephant.png</span> goes on the card whose answer is “elephant”, or makes a new card.
          </p>
          <ol ref={listRef} className="flex max-h-[42vh] flex-col gap-2.5 overflow-y-auto pr-1">
            {questions.map((q, i) => {
              const needs = !q.prompt.trim() && !q.media && !!q.answer.trim();
              return (
                <li
                  key={q.id}
                  className={cn(
                    "grid grid-cols-[64px_minmax(0,1fr)_40px] items-center gap-2 rounded-2xl p-3 sm:grid-cols-[28px_64px_minmax(0,1.6fr)_minmax(0,1fr)_40px]",
                    needs ? "bg-amber-50/70 ring-1 ring-amber-200" : "bg-slate-50",
                  )}
                >
                  <span className="hidden font-display font-black text-ink-soft sm:block">{i + 1}</span>
                  <div className="row-span-2 sm:row-span-1">
                    <MediaSlot
                      media={q.media}
                      index={i}
                      needsPicture={needs}
                      onOpenPicker={() => setPickerFor(q.id)}
                      onError={setError}
                      onChange={(media, fileName) =>
                        updateQ(q.id, { media, ...(media && fileName && !q.answer.trim() ? { answer: answerFromFilename(fileName) } : {}) })
                      }
                    />
                  </div>
                  <input
                    value={q.prompt}
                    onChange={(e) => updateQ(q.id, { prompt: e.target.value })}
                    placeholder={q.media ? "Question (optional with a picture)" : "Question"}
                    aria-label={`Question ${i + 1}`}
                    className="h-11 min-w-0 rounded-xl border-2 border-slate-200 bg-white px-3 text-ink focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100"
                  />
                  <button
                    type="button"
                    onClick={() => setQuestions((qs) => (qs.length > 1 ? qs.filter((x) => x.id !== q.id) : [blankQuestion()]))}
                    aria-label={`Delete question ${i + 1}`}
                    className="row-span-2 grid size-10 place-items-center rounded-xl text-ink-soft hover:bg-coral-50 hover:text-coral-600 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-300 sm:order-last sm:row-span-1"
                  >
                    <Trash2 className="size-5" aria-hidden="true" />
                  </button>
                  <input
                    value={q.answer}
                    onChange={(e) => updateQ(q.id, { answer: e.target.value })}
                    placeholder="Answer"
                    aria-label={`Answer ${i + 1}`}
                    className="h-11 min-w-0 rounded-xl border-2 border-slate-200 bg-white px-3 text-ink focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100"
                  />
                </li>
              );
            })}
          </ol>
          {dropping && (
            <div className="pointer-events-none absolute inset-0 grid place-items-center rounded-2xl bg-brand-50/90 font-display text-xl font-black text-brand-700">
              Drop pictures to add them
            </div>
          )}
        </div>
        <Button variant="ghost" size="sm" className="-mt-2 self-start" onClick={() => append([blankQuestion()])}>
          <Plus className="size-4" aria-hidden="true" /> Add a question
        </Button>

        {needPicture > 0 && (
          <p className="-mt-3 rounded-xl bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-900 ring-1 ring-amber-200">
            {plural(needPicture, "card")} still {needPicture === 1 ? "needs" : "need"} a picture or a question. {needPicture === 1 ? "It" : "They"} won&apos;t be saved until you add one.
          </p>
        )}
        {error && (
          <p role="alert" className="rounded-xl bg-coral-50 px-4 py-3 font-semibold text-coral-700">
            {error}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-2.5 border-t border-slate-100 pt-5">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save}>{saveLabel ?? (editing ? "Save changes" : "Create set")}</Button>
        </div>
      </div>

      <MediaPickerModal
        open={!!pickerFor}
        onClose={() => setPickerFor(null)}
        onPick={(media: QuestionMedia, pickNote?: string) => {
          if (!pickFor) return;
          if (pickNote) setNote(pickNote);
          updateQ(pickFor.id, { media, ...(!pickFor.answer.trim() && media.kind === "upload" && media.name ? { answer: answerFromFilename(media.name) } : {}) });
        }}
        onSuggestAnswer={(answer) => {
          if (pickFor && !pickFor.answer.trim()) updateQ(pickFor.id, { answer });
        }}
      />
      <LessonImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        plan={plan}
        mode="append"
        onAppend={(items, message) => {
          append(items.map(toQuestion));
          setNote(message);
          setImportOpen(false);
        }}
      />
    </Modal>
  );
}
