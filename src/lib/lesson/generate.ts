/**
 * The built-in question generator. It works without any AI key: every question
 * is built from words, meanings and sentence patterns found in the teacher's own
 * lesson, so answers are always right. When an AI key is added later, the API
 * route can write richer questions; this stays as the fallback.
 */
import { presetForWord, presetMedia } from "@/lib/media/presets";
import type { PlayableQuestion } from "@/lib/types";
import { seededRandom, shuffle } from "@/lib/utils";
import { normalizeKey, type LessonSection } from "./parse";

export interface GeneratedSet {
  title: string;
  sectionIds: string[];
  questions: PlayableQuestion[];
}

type Kind = "qa" | "meaning" | "patternAnswer" | "picture" | "missing" | "patternQuestion" | "oddOne" | "unscramble" | "reverse" | "firstLetter";
const ORDER: Kind[] = ["qa", "meaning", "patternAnswer", "picture", "missing", "patternQuestion", "oddOne", "unscramble", "reverse", "firstLetter"];

const letters = (s: string) => s.replace(/[^\p{L}]/gu, "");
const isFiller = (a?: string) => !a || /^[.…\s'’]*$/.test(a);

function missingLetters(term: string, rand: () => number): string | null {
  const chars = [...term];
  const slots = chars.map((c, i) => ({ c, i })).filter(({ c, i }) => /\p{L}/u.test(c) && i > 0 && chars[i - 1] !== " ");
  if (letters(term).length < 4 || slots.length < 3) return null;
  const hideCount = Math.max(1, Math.round(slots.length * 0.4));
  const hide = new Set(shuffle(slots, rand).slice(0, hideCount).map((s) => s.i));
  return term
    .split(" ")
    .map((word, wi, words) => {
      const offset = words.slice(0, wi).reduce((n, w) => n + w.length + 1, 0);
      const shown = [...word].map((c, ci) => (hide.has(offset + ci) ? "_" : c));
      // Apostrophes and hyphens stay attached: "o’c _ o c k", not "o ’ c _ o c k".
      return shown.reduce((acc, t, i) => (i === 0 ? t : /['’-]/.test(t) || /['’-]$/.test(acc) ? acc + t : `${acc} ${t}`), "");
    })
    .join("  /  ");
}

function scramble(term: string, rand: () => number): string | null {
  if (/\s/.test(term)) return null;
  const l = letters(term);
  if (l.length < 4 || l.length > 11) return null;
  for (let tries = 0; tries < 6; tries++) {
    const mixed = shuffle([...l.toUpperCase()], rand).join(" ");
    if (mixed.replace(/ /g, "") !== l.toUpperCase()) return mixed;
  }
  return null;
}

/** A possible question and the lesson word it tests (so one word isn't asked twice). */
interface Cand extends PlayableQuestion {
  word?: string;
}

function sectionCandidates(section: LessonSection, others: LessonSection[], seed: string): Record<Kind, Cand[]> {
  const rand = seededRandom(`${seed}:${section.title}`);
  const c: Record<Kind, Cand[]> = {
    qa: [], meaning: [], patternAnswer: [], picture: [], missing: [], patternQuestion: [], oddOne: [], unscramble: [], reverse: [], firstLetter: [],
  };
  const terms = shuffle(section.terms, rand);

  section.qa.forEach((q) => c.qa.push({ prompt: q.prompt, answer: q.answer }));

  // "What's the question?" only when the answer points to one question (not just "It's …").
  const answerUses = new Map<string, number>();
  [section, ...others].forEach((s) => s.patterns.forEach((p) => p.answer && answerUses.set(normalizeKey(p.answer), (answerUses.get(normalizeKey(p.answer)) ?? 0) + 1)));
  for (const p of section.patterns) {
    if (isFiller(p.answer)) continue;
    c.patternAnswer.push({ prompt: `How do you answer: “${p.question}”`, answer: p.answer! });
    const distinctive = letters(p.answer!.replace(/…|\.\.\./g, "")).length >= 5 && (answerUses.get(normalizeKey(p.answer!)) ?? 0) <= 1;
    if (/\?/.test(p.question) && distinctive) c.patternQuestion.push({ prompt: `What’s the question? “${p.answer}”`, answer: p.question });
  }

  for (const t of terms) {
    const preset = presetForWord(t.term);
    const word = t.term;
    if (preset) c.picture.push({ prompt: preset.prompt ?? "What is this?", answer: t.term, media: presetMedia(preset), word });
    if (t.meaning) {
      const ask = { prompt: `What does “${t.term}” mean?`, answer: t.meaning, word };
      const reverse = { prompt: `Which word means “${t.meaning}”?`, answer: t.term, word };
      // Long definitions make better clues than answers.
      const long = t.meaning.split(/\s+/).length > 4;
      c.meaning.push(long ? reverse : ask);
      c.reverse.push(long ? ask : reverse);
    }
    const gap = missingLetters(t.term, rand);
    if (gap) c.missing.push({ prompt: `Fill in the missing letters: ${gap}`, answer: t.term, word });
    const mix = scramble(t.term, rand);
    if (mix) c.unscramble.push({ prompt: `Unscramble the letters: ${mix}`, answer: t.term, word });
  }

  // "Starts with L and has 8 letters" – only when that clue points to one word.
  const single = section.terms.filter((t) => !/\s/.test(t.term) && letters(t.term).length >= 4);
  for (const t of shuffle(single, rand)) {
    const first = letters(t.term)[0].toUpperCase();
    const len = letters(t.term).length;
    const twins = single.filter((o) => letters(o.term)[0].toUpperCase() === first && letters(o.term).length === len);
    if (twins.length === 1) c.firstLetter.push({ prompt: `A word from “${section.topic}”: it starts with “${first}” and has ${len} letters.`, answer: t.term, word: t.term });
  }

  // Odd one out: three words that belong together and one from somewhere else.
  const groups = new Map<number, string[]>();
  section.terms.forEach((t) => groups.set(t.group ?? 0, [...(groups.get(t.group ?? 0) ?? []), t.term]));
  const outsiders = shuffle(
    [
      ...others.flatMap((o) => o.terms.map((t) => t.term)),
      ...section.terms.map((t) => t.term),
    ],
    rand,
  );
  for (const [g, words] of groups) {
    if (words.length < 3) continue;
    const pool = shuffle(words, rand);
    for (let i = 0; i + 2 < pool.length && c.oddOne.length < 3; i += 3) {
      const trio = pool.slice(i, i + 3);
      const odd = outsiders.find((w) => !words.includes(w) && !section.terms.some((t) => t.term === w && (t.group ?? 0) === g));
      if (!odd) break;
      outsiders.splice(outsiders.indexOf(odd), 1);
      const options = shuffle([...trio, odd], rand);
      c.oddOne.push({ prompt: `Odd one out: ${options.join(" · ")}`, answer: odd });
    }
  }
  return c;
}

function pick(c: Record<Kind, Cand[]>, max: number): PlayableQuestion[] {
  const out: PlayableQuestion[] = [];
  const usedWords = new Set<string>();
  const usedPrompts = new Set<string>();
  const queues = ORDER.map((k) => ({ k, items: [...c[k]] }));
  let progress = true;
  while (out.length < max && progress) {
    progress = false;
    for (const q of queues) {
      if (out.length >= max) break;
      while (q.items.length) {
        const { word, ...item } = q.items.shift()!;
        const wordKey = word ? normalizeKey(word) : null;
        const promptKey = `${normalizeKey(item.prompt)}|${item.media?.src ?? ""}`;
        if ((wordKey && usedWords.has(wordKey)) || usedPrompts.has(promptKey)) continue;
        if (wordKey) usedWords.add(wordKey);
        usedPrompts.add(promptKey);
        out.push(item);
        progress = true;
        break;
      }
    }
  }
  return out;
}

export function generateFromSections(
  sections: LessonSection[],
  opts: { perSection: number; combined: boolean; title: string; seed?: string; allSections?: LessonSection[] },
): GeneratedSet[] {
  const pool = opts.allSections ?? sections;
  const seed = opts.seed ?? "game-day";
  const perSection = sections.map((s) => ({
    section: s,
    questions: pick(
      sectionCandidates(
        s,
        pool.filter((o) => o.id !== s.id),
        seed,
      ),
      opts.perSection,
    ),
  }));
  if (opts.combined) {
    const questions = perSection.flatMap((p) => p.questions);
    return questions.length ? [{ title: opts.title, sectionIds: sections.map((s) => s.id), questions }] : [];
  }
  return perSection.filter((p) => p.questions.length).map((p) => ({ title: p.section.title, sectionIds: [p.section.id], questions: p.questions }));
}

/** How many questions a section can give, to show next to it before generating. */
export function sectionCapacity(section: LessonSection, all: LessonSection[]): number {
  const c = sectionCandidates(section, all.filter((o) => o.id !== section.id), "count");
  return pick(c, 999).length;
}

/**
 * Cards for the visual editor (Manual mode): one per word, ready for a picture.
 * Words that match a built-in picture get it straight away; words with a meaning
 * get a meaning question; the rest wait for the teacher's own picture.
 */
export function editorCardsFrom(sections: LessonSection[]): PlayableQuestion[] {
  const cards: PlayableQuestion[] = [];
  for (const s of sections) {
    for (const t of s.terms) {
      const preset = presetForWord(t.term);
      if (preset) cards.push({ prompt: preset.prompt ?? "What is this?", answer: t.term, media: presetMedia(preset) });
      else if (t.meaning) cards.push({ prompt: `Which word means “${t.meaning}”?`, answer: t.term });
      else cards.push({ prompt: "", answer: t.term });
    }
    s.qa.forEach((q) => cards.push({ prompt: q.prompt, answer: q.answer }));
    s.patterns.forEach((p) => {
      if (!isFiller(p.answer)) cards.push({ prompt: `How do you answer: “${p.question}”`, answer: p.answer! });
    });
  }
  return cards;
}
