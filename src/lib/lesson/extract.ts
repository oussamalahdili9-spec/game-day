/**
 * Reads the text out of a lesson file in the browser: PDF, Word (.docx), CSV,
 * plain text or Markdown. Tables are kept as rows with their column names, so a
 * course outline's units stay matched to their vocabulary.
 */
import { strFromU8, unzipSync } from "fflate";
import { layoutPdfPages } from "./layout";
import { readPdfPages, type PdfJsModule } from "./pdf";

export const LESSON_ACCEPT = ".pdf,.docx,.txt,.md,.csv,.tsv,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,text/csv,text/markdown";
export const MAX_LESSON_BYTES = 25 * 1024 * 1024;
const MAX_TEXT = 400_000;

export interface ExtractedText {
  text: string;
  kind: "pdf" | "docx" | "csv" | "text";
  name: string;
  note?: string;
}

export class LessonFileError extends Error {}

function baseName(name: string): string {
  return name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim() || "Imported lesson";
}

/* ---------- Word (.docx) ---------- */

function decodeXml(s: string): string {
  return s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&amp;/g, "&");
}

type Cell = string[];
type Row = Cell[];

const TITLE_COLUMN = /^(unit|lesson|topic|chapter|module|theme|title|bài|chủ đề)\b/i;

/** Table rows → text lines, the same shape the PDF reader produces. */
export function renderTable(rows: Row[]): string[] {
  const nonEmpty = rows.filter((r) => r.some((c) => c.join("").trim()));
  if (!nonEmpty.length) return [];
  const width = Math.max(...nonEmpty.map((r) => r.length));
  const short = (c: Cell) => c.length <= 1 && c.join(" ").length <= 100;

  // Two-column lists (word | meaning, question | answer) stay one line per row.
  if (width === 2 && nonEmpty.every((r) => r.every(short))) {
    return [...nonEmpty.map((r) => r.map((c) => c.join(" ").trim()).join(" | ")), ""];
  }

  const first = nonEmpty[0];
  const isHeader =
    nonEmpty.length > 1 &&
    first.length >= 2 &&
    first.every((c) => {
      const t = c.join(" ").trim();
      return c.length <= 1 && t.length > 0 && t.length <= 40 && !/^\d+$/.test(t) && !/[?.!]$/.test(t);
    });
  const header = isHeader ? first.map((c) => c.join(" ").trim().replace(/[:：]\s*$/, "")) : null;
  const out: string[] = [];
  for (const row of isHeader ? nonEmpty.slice(1) : nonEmpty) {
    row.forEach((cell, ci) => {
      const paras = cell.map((p) => p.trim()).filter(Boolean);
      if (!paras.length || paras.every((p) => /^\d+$/.test(p))) return;
      const label = header?.[ci];
      if (label && TITLE_COLUMN.test(label)) out.push(paras.join(" "));
      else if (label) out.push(`${label}:`, ...paras);
      else out.push(...paras);
    });
    out.push("");
  }
  return out;
}

export function docxXmlToText(xml: string): string {
  const out: string[] = [];
  const tables: Array<{ rows: Row[]; row: Row | null; cell: Cell | null }> = [];
  let para: string | null = null;
  let style = "";
  let list = false;
  let inText = false;
  const re = /<(\/?)(w:p|w:tbl|w:tr|w:tc|w:t|w:tab|w:br|w:cr|w:pStyle|w:numPr)(?=[\s>/])([^>]*?)(\/?)>|<[^>]+>|([^<]+)/g;
  let m: RegExpExecArray | null;
  const push = (line: string) => {
    const t = tables[tables.length - 1];
    if (t?.cell) t.cell.push(line);
    else out.push(line);
  };
  while ((m = re.exec(xml))) {
    const [, closing, tag, attrs, selfClosing, text] = m;
    if (text !== undefined) {
      if (inText && para !== null) para += decodeXml(text);
      continue;
    }
    if (!tag) continue;
    switch (tag) {
      case "w:p":
        if (selfClosing) push("");
        else if (!closing) {
          para = "";
          style = "";
          list = false;
        } else if (para !== null) {
          let line = para.replace(/[  ]+/g, " ").trim();
          if (line && /^(heading\s*[1-3]|title|subtitle)$/i.test(style.replace(/([a-z])(\d)/i, "$1 $2"))) line = `# ${line}`;
          else if (line && list && !/^[-•*]/.test(line)) line = `- ${line}`;
          push(line);
          para = null;
        }
        break;
      case "w:pStyle":
        style = attrs.match(/w:val="([^"]+)"/)?.[1] ?? "";
        break;
      case "w:numPr":
        if (!closing) list = true;
        break;
      case "w:t":
        inText = !closing && !selfClosing;
        break;
      case "w:tab":
        if (para !== null) para += "\t";
        break;
      case "w:br":
      case "w:cr":
        if (para !== null) para += "\n";
        break;
      case "w:tbl":
        if (!closing) tables.push({ rows: [], row: null, cell: null });
        else {
          const t = tables.pop();
          if (t) renderTable(t.rows).forEach(push);
        }
        break;
      case "w:tr": {
        const t = tables[tables.length - 1];
        if (!t) break;
        if (!closing) t.row = [];
        else if (t.row) {
          t.rows.push(t.row);
          t.row = null;
        }
        break;
      }
      case "w:tc": {
        const t = tables[tables.length - 1];
        if (!t) break;
        if (!closing) t.cell = [];
        else if (t.cell) {
          // Line breaks inside a cell paragraph become separate lines.
          t.row?.push(t.cell.flatMap((p) => p.split("\n")));
          t.cell = null;
        }
        break;
      }
    }
  }
  return out
    .flatMap((l) => l.split("\n"))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

async function readDocx(file: File): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(bytes, { filter: (f) => f.name === "word/document.xml" });
  } catch {
    throw new LessonFileError("This Word file couldn't be opened. If it's an old .doc file, save it as .docx and try again.");
  }
  const xml = files["word/document.xml"];
  if (!xml) throw new LessonFileError("This doesn't look like a Word (.docx) document.");
  return docxXmlToText(strFromU8(xml));
}

/* ---------- CSV / TSV ---------- */

export function parseDelimited(text: string): string[][] {
  const sample = text.split("\n").slice(0, 10).join("\n");
  const counts = { "\t": (sample.match(/\t/g) ?? []).length, ";": (sample.match(/;/g) ?? []).length, ",": (sample.match(/,/g) ?? []).length };
  const delim = counts["\t"] >= Math.max(counts[","], counts[";"]) && counts["\t"] > 0 ? "\t" : counts[";"] > counts[","] ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"' && !cell) quoted = true;
    else if (ch === delim) {
      row.push(cell.trim());
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell.trim());
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (cell || row.length) {
    row.push(cell.trim());
    rows.push(row);
  }
  return rows.filter((r) => r.some(Boolean));
}

export function csvToText(text: string): string {
  const rows = parseDelimited(text);
  if (!rows.length) return "";
  const head = rows[0].map((h) => h.toLowerCase());
  const find = (re: RegExp) => head.findIndex((h) => re.test(h));
  const qCol = find(/question|prompt|clue/);
  const aCol = find(/answer|solution/);
  const wCol = find(/^(word|term|vocab|vocabulary|english|phrase)/);
  const mCol = find(/meaning|definition|translation|vietnamese|explanation/);
  const uCol = find(/^(unit|lesson|topic|chapter|module|week|theme|bài)/);
  const hasHeader = qCol >= 0 || aCol >= 0 || wCol >= 0 || mCol >= 0 || uCol >= 0;
  const [left, right] = qCol >= 0 && aCol >= 0 ? [qCol, aCol] : wCol >= 0 ? [wCol, mCol] : uCol === 0 ? [1, 2] : [0, 1];
  const out: string[] = [];
  let lastUnit = "";
  for (const r of hasHeader ? rows.slice(1) : rows) {
    if (uCol >= 0 && r[uCol] && r[uCol] !== lastUnit) {
      lastUnit = r[uCol];
      const u = /^\d+$/.test(lastUnit) ? `${rows[0][uCol]} ${lastUnit}` : lastUnit;
      out.push("", u);
    }
    const a = r[left] ?? "";
    const b = right >= 0 ? (r[right] ?? "") : "";
    if (a && b) out.push(`${a} | ${b}`);
    else if (a) out.push(a);
  }
  return out.join("\n").trim();
}

/* ---------- PDF ---------- */

let pdfjsPromise: Promise<PdfJsModule> | null = null;

function loadPdfJs(): Promise<PdfJsModule> {
  if (!pdfjsPromise) {
    // Served from /public so the 2 MB reader only downloads when a teacher opens a PDF.
    const src = "/pdfjs/pdf.min.mjs";
    pdfjsPromise = import(/* webpackIgnore: true */ /* turbopackIgnore: true */ src).then((mod: PdfJsModule & { GlobalWorkerOptions: { workerSrc: string } }) => {
      mod.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs";
      return mod;
    });
    pdfjsPromise.catch(() => (pdfjsPromise = null));
  }
  return pdfjsPromise;
}

async function readPdf(file: File): Promise<{ text: string; note?: string }> {
  let pdfjs: PdfJsModule;
  try {
    pdfjs = await loadPdfJs();
  } catch {
    throw new LessonFileError("The PDF reader didn't load. Check your connection and try again.");
  }
  let result: Awaited<ReturnType<typeof readPdfPages>>;
  try {
    result = await readPdfPages(pdfjs, new Uint8Array(await file.arrayBuffer()));
  } catch (e) {
    const msg = e instanceof Error ? e.message : "";
    if (/password/i.test(msg)) throw new LessonFileError("This PDF is password-protected. Remove the password and try again.");
    throw new LessonFileError("This PDF couldn't be read. Try exporting it again, or upload the Word version.");
  }
  const text = layoutPdfPages(result.pages);
  if (text.replace(/\s/g, "").length < 20) {
    throw new LessonFileError("This PDF has no selectable text (it may be a scan or photos of pages). Upload the Word version, or copy the text and paste it instead.");
  }
  const note = result.totalPages > result.pages.length ? `Read the first ${result.pages.length} of ${result.totalPages} pages.` : undefined;
  return { text, note };
}

/* ---------- entry point ---------- */

export async function extractLessonText(file: File): Promise<ExtractedText> {
  if (file.size > MAX_LESSON_BYTES) throw new LessonFileError("That file is over 25 MB. Try a smaller file or paste the text.");
  const name = baseName(file.name);
  const ext = file.name.toLowerCase().split(".").pop() ?? "";
  let out: ExtractedText;
  if (ext === "pdf" || file.type === "application/pdf") {
    const { text, note } = await readPdf(file);
    out = { text, kind: "pdf", name, note };
  } else if (ext === "docx") {
    out = { text: await readDocx(file), kind: "docx", name };
  } else if (ext === "doc") {
    throw new LessonFileError("Old .doc files can't be read. Open it in Word and save it as .docx, then upload that.");
  } else if (ext === "csv" || ext === "tsv" || file.type === "text/csv") {
    out = { text: csvToText(await file.text()), kind: "csv", name };
  } else if (["txt", "md", "markdown", "text"].includes(ext) || file.type.startsWith("text/")) {
    out = { text: (await file.text()).replace(/^﻿/, ""), kind: "text", name };
  } else {
    throw new LessonFileError("Upload a PDF, Word (.docx), CSV or text file.");
  }
  if (!out.text.trim()) throw new LessonFileError("No text was found in that file.");
  if (out.text.length > MAX_TEXT) {
    out.text = out.text.slice(0, MAX_TEXT);
    out.note = "This file is very long, so only the first part was read.";
  }
  return out;
}
