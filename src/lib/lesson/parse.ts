/**
 * Reads lesson text (a single lesson, a vocabulary list or a whole course outline)
 * and pulls out what a game can use: the lessons/units, their vocabulary (with
 * meanings when the text gives them), sentence patterns and any question–answer
 * pairs. Pure functions with no browser APIs, so they can be tested anywhere.
 */

export interface LessonTerm {
  term: string;
  meaning?: string;
  /** Words listed together in the source (e.g. "Monday … Sunday; do housework …") share a group. */
  group?: number;
}

export interface LessonPattern {
  question: string;
  answer?: string;
}

export interface LessonQA {
  prompt: string;
  answer: string;
}

export interface LessonSection {
  id: string;
  title: string;
  /** "My friends" for "Unit 1: My friends". */
  topic: string;
  terms: LessonTerm[];
  patterns: LessonPattern[];
  qa: LessonQA[];
}

export interface ParsedLesson {
  title: string;
  sections: LessonSection[];
  /** "course" when several lessons/units were found. */
  kind: "course" | "lesson";
  counts: { sections: number; terms: number; patterns: number; qa: number };
}

/* ---------- small helpers ---------- */

const KEYWORDS = ["unit", "chapter", "module", "lesson", "topic", "theme", "week", "part", "bài", "chủ đề"] as const;
const HEADING =
  /^(?:#{1,4}\s*)?(unit|chapter|module|lesson|topic|theme|week|part|bài|chủ đề)\s*[-#.]?\s*(\d{1,3}|[ivxlc]{1,6})(?![\d–-]*\s*[–-]\s*\d)\b\s*[:.\-–—)|]?\s*(.*)$/iu;
const STOP_SECTION = /^(?:#{1,4}\s*)?(?:\d+(?:st|nd|rd|th)\s+)?(extension|review|revision|self[- ]?check|test|exam|assessment|back-?up|mid-?term|final|semester|progress check|practice test|answer key)\b/i;
const LABEL = /^([\p{L}][\p{L}\p{M} /&'’()-]{1,40}?)\s*[:：]\s*(.*)$/u;
const VOCAB_LABEL = /vocab|key ?words?|new words|word ?list|^words?$|glossary|spelling|từ vựng|terms?$/i;
const PATTERN_LABEL = /sentence|pattern|structure|grammar|language|phrases?|useful|model|question list|questions?$|expressions?|mẫu câu|ngữ pháp|dialogue/i;
const META_WORDS = /\b(units?|weeks?|lessons?|vocabulary|sentence|patterns?|pages?|p\.\s?\d|SB\d|AB\d|review|semester|test)\b/i;
const STOP_TERMS = new Set(["a", "an", "the", "and", "or", "but", "at", "in", "on", "of", "to", "is", "are", "be", "it", "etc", "e.g"]);
const DASH_START = /^[–—-]\s*/;
const SEP_PAIR = /^(.{1,60}?)\s+(?:[–—=|]|-{1,2}|:)\s+(.{1,160})$/u;
const ROMAN: Record<string, number> = { i: 1, v: 5, x: 10, l: 50, c: 100 };

function romanToInt(s: string): number {
  let total = 0;
  const chars = s.toLowerCase().split("");
  chars.forEach((ch, i) => {
    const v = ROMAN[ch] ?? 0;
    const next = ROMAN[chars[i + 1]] ?? 0;
    total += v < next ? -v : v;
  });
  return total;
}

function clean(s: string): string {
  return s
    .replace(/[​-‍﻿]/g, "")
    .replace(/ /g, " ")
    .replace(/[•●▪◦■□➢►✓✔]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

function cap(s: string): string {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}

function stripRefs(s: string): string {
  return s
    .replace(/\b(?:SB|AB|WB|TB)\d?\s*[:.]?\s*(?:p{1,2}\.?\s*)?\d+(?:\s*[–-]\s*\d+)?/gi, "")
    .replace(/\(\s*(?:p{1,2}\.?|pages?)\s*\d+(?:\s*[–-]\s*\d+)?\s*\)/gi, "")
    .replace(/\b(?:p{1,2}\.|pages?)\s*\d+(?:\s*[–-]\s*\d+)?/gi, "")
    .replace(/\(\s*\)|\[\s*\]/g, "")
    .replace(/\s*[|,;:–—-]\s*$/, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export function normalizeKey(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[’']/g, "'")
    .replace(/[^\p{L}\p{N}' ]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanTerm(raw: string): string {
  return clean(raw)
    .replace(/^[-–—*\d.)\s]+/, "")
    .replace(/\s*\((?:n|v|adj|adv|prep|pl|sing|phr|v\.?\s*phr)\.?\)\s*/gi, " ")
    .replace(/\s*\/[^/]{1,40}\/\s*/g, " ") // phonetics like /ˈæp.əl/
    .replace(/[.;:!]+$/, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function usableTerm(t: string): boolean {
  if (!t || t.length < 2 || t.length > 40) return false;
  if (STOP_TERMS.has(t.toLowerCase())) return false;
  if (/\d/.test(t) || /[?…()[\]+=]|\.\.\./.test(t)) return false;
  if (META_WORDS.test(t)) return false;
  if (t.split(/\s+/).length > 4) return false;
  return /\p{L}/u.test(t);
}

/** "Monday, Tuesday; do housework, listen to music" → terms with group numbers. */
function termsFromList(text: string, groupStart: number): LessonTerm[] {
  const out: LessonTerm[] = [];
  text.split(/\s*;\s*/).forEach((chunk, gi) => {
    chunk
      .split(/\s*,\s*|\s+\/\s+/)
      .map(cleanTerm)
      .filter(usableTerm)
      .forEach((term) => out.push({ term, group: groupStart + gi }));
  });
  return out;
}

function pairFrom(line: string): { left: string; right: string } | null {
  const l = clean(line).replace(/^\d+[.)]\s+/, "").replace(/^[-*]\s+/, "");
  if (l.includes(" | ")) {
    const [left, ...rest] = l.split(" | ");
    const right = rest.join(" | ").trim();
    return left.trim() && right ? { left: left.trim(), right } : null;
  }
  if (l.includes("\t")) {
    const [left, right] = l.split(/\t+/);
    return left?.trim() && right?.trim() ? { left: left.trim(), right: right.trim() } : null;
  }
  const m = l.match(SEP_PAIR);
  if (!m) return null;
  const left = m[1].trim();
  const right = m[2].trim();
  if (left.split(/\s+/).length > 5 || !right) return null;
  return { left, right };
}

const HEADER_LEFT = /^(word|words|term|terms|english|vocabulary|question|questions|q|prompt)$/i;
const HEADER_RIGHT = /^(meaning|meanings|definition|definitions|translation|vietnamese|answer|answers|a)$/i;
const isHeaderPair = (p: { left: string; right: string }) => HEADER_LEFT.test(p.left.trim()) && HEADER_RIGHT.test(p.right.trim());

const QUESTION_HEAD = /^(?:q(?:uestion)?\s*\d*\s*[:.)]\s*)/i;
const ANSWER_HEAD = /^(?:a(?:nswer|ns)?\s*\d*\s*[:.)]\s*)/i;

/* ---------- section builder ---------- */

interface Draft extends LessonSection {
  num: number | null;
  keyword: string;
  groupCounter: number;
  ignore?: boolean;
}

function newSection(title: string, topic: string, keyword: string, num: number | null, ignore = false): Draft {
  return { id: "", title, topic, terms: [], patterns: [], qa: [], keyword, num, groupCounter: 0, ignore };
}

function pickHeadingKeyword(lines: string[]): string | null {
  const seen = new Map<string, Set<number>>();
  for (const line of lines) {
    const m = line.match(HEADING);
    if (!m || line.length > 140) continue;
    const kw = m[1].toLowerCase();
    const num = /^\d+$/.test(m[2]) ? Number(m[2]) : romanToInt(m[2]);
    if (!seen.has(kw)) seen.set(kw, new Set());
    seen.get(kw)!.add(num);
  }
  for (const kw of KEYWORDS) {
    if ((seen.get(kw)?.size ?? 0) >= 2) return kw;
  }
  for (const kw of KEYWORDS) if (seen.has(kw)) return kw;
  return null;
}

function headingFrom(line: string, keyword: string): { title: string; topic: string; num: number } | null {
  const m = line.match(HEADING);
  if (!m || m[1].toLowerCase() !== keyword || line.length > 140) return null;
  const num = /^\d+$/.test(m[2]) ? Number(m[2]) : romanToInt(m[2]);
  let rest = stripRefs(m[3] ?? "");
  // "Unit 1 Vocabulary: cat, dog" — a field, not a title.
  const asLabel = rest.match(LABEL);
  if (asLabel && (VOCAB_LABEL.test(asLabel[1]) || PATTERN_LABEL.test(asLabel[1]))) rest = "";
  if (rest.length > 70) rest = rest.slice(0, 70).replace(/\s+\S*$/, "") + "…";
  const kwLabel = cap(m[1].toLowerCase() === "bài" ? "Bài" : m[1].toLowerCase());
  const title = rest ? `${kwLabel} ${num}: ${rest}` : `${kwLabel} ${num}`;
  return { title, topic: rest || `${kwLabel} ${num}`, num };
}

export function parseLesson(input: string, fallbackTitle = "Imported lesson"): ParsedLesson {
  const rawLines = input.replace(/\r\n?/g, "\n").split("\n").map(clean);
  const keyword = pickHeadingKeyword(rawLines);
  const docTitle = guessTitle(rawLines, fallbackTitle);

  const sections: Draft[] = [];
  const preamble = newSection(docTitle, docTitle, "", null);
  let current: Draft = preamble;
  let field: "vocab" | "pattern" | "other" | null = null;
  const last: { question: { question: string; section: Draft } | null } = { question: null };
  let pendingQ: string | null = null;
  const loosePairs: Array<{ left: string; right: string; section: Draft }> = [];
  const looseWords: Array<{ term: string; section: Draft; line: number }> = [];

  const addPattern = (q: string, a?: string) => {
    const question = stripRefs(q.replace(DASH_START, "")).trim();
    if (!question) return;
    current.patterns.push({ question, answer: a?.trim() || undefined });
    last.question = /\?/.test(question) ? { question, section: current } : null;
  };

  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i];
    if (!line) {
      field = null;
      last.question = null;
      continue;
    }

    // New lesson / unit heading.
    const h = keyword ? headingFrom(line, keyword) : null;
    if (h) {
      const existing = sections.find((s) => s.num === h.num && s.keyword === keyword && !s.ignore);
      if (existing) current = existing; // The same unit continued on the next page or table row.
      else {
        current = newSection(h.title, h.topic, keyword!, h.num);
        sections.push(current);
      }
      // "Unit 3: Animals – cat, dog, bird" keeps its words.
      const after = line.match(HEADING)?.[3] ?? "";
      const asLabel = after.match(LABEL);
      if (asLabel && VOCAB_LABEL.test(asLabel[1])) {
        current.terms.push(...termsFromList(asLabel[2], current.groupCounter++));
        field = "vocab";
      } else field = null;
      continue;
    }
    if (STOP_SECTION.test(line) && line.length < 70 && (i === 0 || !rawLines[i - 1])) {
      current = newSection(stripRefs(line), stripRefs(line), "review", null, true);
      sections.push(current);
      field = null;
      continue;
    }
    // Markdown or Word headings split a document with no "Unit/Lesson" words.
    if (!keyword && /^#{1,3}\s+\S/.test(line)) {
      const t = stripRefs(line.replace(/^#+\s*/, ""));
      current = newSection(t, t, "heading", sections.length + 1);
      sections.push(current);
      field = null;
      continue;
    }

    // "Label: value" fields.
    const lab = line.match(LABEL);
    if (lab && !/\?/.test(lab[1]) && lab[1].split(/\s+/).length <= 4) {
      const name = lab[1];
      const value = lab[2].trim();
      if (VOCAB_LABEL.test(name)) {
        field = "vocab";
        if (value) current.terms.push(...termsFromList(value, current.groupCounter++));
        continue;
      }
      if (PATTERN_LABEL.test(name) && !QUESTION_HEAD.test(line)) {
        field = "pattern";
        if (value) addPattern(value);
        continue;
      }
      if (!QUESTION_HEAD.test(line) && !ANSWER_HEAD.test(line) && name.split(/\s+/).length <= 3 && !pairFrom(line)) {
        field = "other";
        continue;
      }
    }

    // Explicit Q: / A: pairs.
    if (QUESTION_HEAD.test(line)) {
      pendingQ = line.replace(QUESTION_HEAD, "").trim();
      continue;
    }
    if (ANSWER_HEAD.test(line) && pendingQ) {
      const answer = line.replace(ANSWER_HEAD, "").trim();
      if (answer) current.qa.push({ prompt: pendingQ, answer });
      pendingQ = null;
      continue;
    }

    if (field === "vocab") {
      const pair = pairFrom(line);
      if (pair && isHeaderPair(pair)) continue;
      if (pair && usableTerm(cleanTerm(pair.left))) current.terms.push({ term: cleanTerm(pair.left), meaning: pair.right, group: current.groupCounter });
      else current.terms.push(...termsFromList(line.replace(/^[-*]\s*/, ""), current.groupCounter++));
      continue;
    }

    // Answer line under a question ("– I’m from …").
    const lq = last.question;
    if (DASH_START.test(line) && lq && lq.section === current) {
      const ans = line.replace(DASH_START, "").trim();
      const prevPattern = current.patterns[current.patterns.length - 1];
      if (prevPattern && prevPattern.question === lq.question) prevPattern.answer = prevPattern.answer ? `${prevPattern.answer} / ${ans}` : ans;
      continue;
    }

    if (field === "pattern") {
      const text = line.replace(/^[-*]\s*/, "");
      const inline = text.match(/^(.+?\?)\s*[–—-]\s+(.+)$/);
      if (inline) addPattern(inline[1], inline[2]);
      else addPattern(text);
      continue;
    }
    if (field === "other") continue;

    // Free text: "What is 7 x 8? | 56", "Question? – Answer", "word – meaning", plain word lists.
    const qInline = line.replace(/^\d+[.)]\s+/, "").match(/^(.{4,200}?\?)\s*(?:[–—|=]|-{1,2}|answer\s*:)\s*(.{1,120})$/i);
    if (qInline) {
      current.qa.push({ prompt: qInline[1].trim(), answer: qInline[2].trim() });
      continue;
    }
    const pair = pairFrom(line);
    if (pair) {
      loosePairs.push({ ...pair, section: current });
      continue;
    }
    const noBullet = line.replace(/^[-*]\s+|^\d+[.)]\s+/, "");
    if (/,/.test(noBullet) && !/[.!?]$/.test(noBullet)) {
      const items = termsFromList(noBullet, current.groupCounter);
      if (items.length >= 3 && items.length >= noBullet.split(",").length * 0.7) {
        current.groupCounter++;
        current.terms.push(...items);
        continue;
      }
    }
    if (noBullet.split(/\s+/).length <= 3 && !/[.!?:]$/.test(noBullet) && !/^\p{Lu}[\p{Lu}\s]+$/u.test(noBullet) && usableTerm(cleanTerm(noBullet))) {
      looseWords.push({ term: cleanTerm(noBullet), section: current, line: i });
    }
  }

  // Pairs and one-word lines count only when there are several (a real list, not stray text).
  const pairCount = new Map<Draft, number>();
  loosePairs.forEach((p) => pairCount.set(p.section, (pairCount.get(p.section) ?? 0) + 1));
  for (const p of loosePairs) {
    if ((pairCount.get(p.section) ?? 0) < 2) continue;
    if (isHeaderPair(p)) continue;
    if (/\?\s*$/.test(p.left)) p.section.qa.push({ prompt: p.left, answer: p.right });
    else if (usableTerm(cleanTerm(p.left))) p.section.terms.push({ term: cleanTerm(p.left), meaning: p.right.replace(/[.;]$/, ""), group: p.section.groupCounter });
  }
  // One word per line counts as a word list only in runs of 3+ lines next to each other.
  let run: typeof looseWords = [];
  const flushRun = () => {
    if (run.length >= 3) run.forEach((w) => w.section.terms.push({ term: w.term, group: w.section.groupCounter + 1 }));
    run = [];
  };
  looseWords.forEach((w) => {
    const prev = run[run.length - 1];
    if (prev && (w.line - prev.line > 2 || w.section !== prev.section)) flushRun();
    run.push(w);
  });
  flushRun();

  // Tidy: remove duplicates (first mention wins, across the whole document).
  const seenTerms = new Set<string>();
  const seenPatterns = new Set<string>();
  const seenQa = new Set<string>();
  const all = [preamble, ...sections];
  for (const s of all) {
    s.terms = s.terms.filter((t) => {
      const k = normalizeKey(t.term);
      if (!k || seenTerms.has(k)) {
        // Keep a meaning found later for an earlier bare word.
        return false;
      }
      seenTerms.add(k);
      return true;
    });
    s.patterns = s.patterns.filter((p) => {
      const k = normalizeKey(p.question);
      if (!k || seenPatterns.has(k) || /\bunits?\s*\d/i.test(p.question) || p.question.length > 160) return false;
      seenPatterns.add(k);
      return true;
    });
    s.qa = s.qa.filter((q) => {
      const k = normalizeKey(q.prompt);
      if (!k || seenQa.has(k)) return false;
      seenQa.add(k);
      return true;
    });
  }

  const hasContent = (s: Draft) => s.terms.length + s.qa.length + s.patterns.length > 0;
  // Review / test rows only stay when they add real question–answer material.
  let result = sections.filter((s) => hasContent(s) && (!s.ignore || s.qa.length + s.terms.filter((t) => t.meaning).length >= 3));
  // A document with no headings (or useful text before the first heading) still counts.
  if (hasContent(preamble) && (result.length === 0 || preamble.terms.length + preamble.qa.length >= 3)) {
    result = [{ ...preamble, title: result.length ? "General" : docTitle, topic: result.length ? "General" : docTitle }, ...result];
  }

  const final: LessonSection[] = result.map((s, i) => ({
    id: `sec-${i + 1}`,
    title: s.title,
    topic: s.topic,
    terms: s.terms,
    patterns: s.patterns,
    qa: s.qa,
  }));
  return {
    title: docTitle,
    sections: final,
    kind: final.length > 1 ? "course" : "lesson",
    counts: {
      sections: final.length,
      terms: final.reduce((n, s) => n + s.terms.length, 0),
      patterns: final.reduce((n, s) => n + s.patterns.length, 0),
      qa: final.reduce((n, s) => n + s.qa.length, 0),
    },
  };
}

function guessTitle(lines: string[], fallback: string): string {
  const nonEmpty = lines.filter(Boolean);
  const idx = nonEmpty.findIndex((l) => /^(course outline|syllabus|scheme of work|curriculum|lesson plan|course overview)$/i.test(l));
  if (idx >= 0) {
    const next = nonEmpty.slice(idx + 1).find((l) => l.length <= 70 && !LABEL.test(l));
    if (next) return stripRefs(next.replace(/^#+\s*/, ""));
  }
  const md = nonEmpty.find((l) => /^#\s+\S/.test(l));
  if (md) return stripRefs(md.replace(/^#+\s*/, ""));
  const first = nonEmpty[0];
  if (first && first.length <= 60 && !HEADING.test(first) && !LABEL.test(first) && !pairFrom(first) && !/[,?]/.test(first)) return stripRefs(first);
  return fallback;
}
