"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ClipboardPaste, Crown, Plus, Trash2, WandSparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useUpgrade } from "@/components/upgrade/UpgradeProvider";
import { ACCENT_LIST, ACCENTS } from "@/lib/accents";
import { generateQuestions } from "@/lib/ai";
import { useSets } from "@/lib/sets";
import type { Accent, Plan, Question, QuestionSet } from "@/lib/types";
import { cn, parseQuestionLines, uid } from "@/lib/utils";

const SUBJECTS = ["English", "Maths", "Science", "General"];
const blankQuestion = (): Question => ({ id: uid("q"), prompt: "", answer: "" });

export function SetEditorModal({
  open,
  onClose,
  editing,
  plan,
}: {
  open: boolean;
  onClose: () => void;
  editing: QuestionSet | null;
  plan: Plan;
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
  const [pasteNote, setPasteNote] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setTitle(editing?.title ?? "");
    setSubject(editing?.subject ?? "English");
    setGrade(editing?.grade ?? "");
    setAccent(editing?.accent ?? "brand");
    setQuestions(editing?.questions.length ? editing.questions.map((q) => ({ ...q })) : [blankQuestion(), blankQuestion(), blankQuestion()]);
    setPasteOpen(false);
    setPasteText("");
    setPasteNote(null);
    setError(null);
  }, [open, editing]);

  const updateQ = (id: string, patch: Partial<Question>) => setQuestions((qs) => qs.map((q) => (q.id === id ? { ...q, ...patch } : q)));
  const complete = questions.filter((q) => q.prompt.trim() && q.answer.trim());

  const addPasted = () => {
    const parsed = parseQuestionLines(pasteText);
    if (!parsed.length) {
      setPasteNote("No questions found. Put one per line as: question | answer");
      return;
    }
    setQuestions((qs) => [...qs.filter((q) => q.prompt.trim() || q.answer.trim()), ...parsed.map((p) => ({ id: uid("q"), ...p }))]);
    setPasteText("");
    setPasteOpen(false);
    setPasteNote(`Added ${parsed.length} question${parsed.length === 1 ? "" : "s"}.`);
  };

  const generate = async () => {
    if (plan !== "pro") {
      openUpgrade("The AI Question Generator is a Pro feature.");
      return;
    }
    setGenerating(true);
    const made = await generateQuestions(subject, 6);
    setQuestions((qs) => [...qs.filter((q) => q.prompt.trim() || q.answer.trim()), ...made.map((p) => ({ id: uid("q"), ...p }))]);
    setGenerating(false);
    setPasteNote(`Generated ${made.length} ${subject} questions. Edit any you'd like to change.`);
  };

  const save = () => {
    if (!title.trim()) return setError("Give your set a title.");
    if (!complete.length) return setError("Add at least one question with an answer.");
    saveSet({
      id: editing?.id,
      title: title.trim(),
      subject,
      grade: grade.trim() || "All grades",
      accent,
      questions: complete.map((q) => ({ ...q, prompt: q.prompt.trim(), answer: q.answer.trim() })),
    });
    onClose();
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
            Questions <span className="text-ink-soft">({complete.length} ready)</span>
          </h3>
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
        {pasteNote && <p className="-mt-2 text-sm font-semibold text-emerald-700" aria-live="polite">{pasteNote}</p>}

        <ol className="flex max-h-[42vh] flex-col gap-2.5 overflow-y-auto pr-1">
          {questions.map((q, i) => (
            <li key={q.id} className="grid items-center gap-2 rounded-2xl bg-slate-50 p-3 sm:grid-cols-[28px_minmax(0,1.6fr)_minmax(0,1fr)_40px]">
              <span className="font-display font-black text-ink-soft">{i + 1}</span>
              <input
                value={q.prompt}
                onChange={(e) => updateQ(q.id, { prompt: e.target.value })}
                placeholder="Question"
                aria-label={`Question ${i + 1}`}
                className="h-11 rounded-xl border-2 border-slate-200 bg-white px-3 text-ink focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100"
              />
              <input
                value={q.answer}
                onChange={(e) => updateQ(q.id, { answer: e.target.value })}
                placeholder="Answer"
                aria-label={`Answer ${i + 1}`}
                className="h-11 rounded-xl border-2 border-slate-200 bg-white px-3 text-ink focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100"
              />
              <button
                type="button"
                onClick={() => setQuestions((qs) => (qs.length > 1 ? qs.filter((x) => x.id !== q.id) : [blankQuestion()]))}
                aria-label={`Delete question ${i + 1}`}
                className="grid size-10 place-items-center rounded-xl text-ink-soft hover:bg-coral-50 hover:text-coral-600 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-300"
              >
                <Trash2 className="size-5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ol>
        <Button variant="ghost" size="sm" className="-mt-2 self-start" onClick={() => setQuestions((qs) => [...qs, blankQuestion()])}>
          <Plus className="size-4" aria-hidden="true" /> Add a question
        </Button>

        {error && (
          <p role="alert" className="rounded-xl bg-coral-50 px-4 py-3 font-semibold text-coral-700">
            {error}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-2.5 border-t border-slate-100 pt-5">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save}>{editing ? "Save changes" : "Create set"}</Button>
        </div>
      </div>
    </Modal>
  );
}
