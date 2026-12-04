/**
 * Turns positioned PDF text (from pdf.js) back into readable lines.
 *
 * Ordinary pages become lines and paragraphs. When a page draws a table (cell
 * backgrounds or border lines), each piece of text is placed in its table cell
 * and the table is rebuilt row by row, cell by cell. That keeps a unit's title,
 * vocabulary and sentence patterns together, the way a teacher reads them.
 */
export interface PdfItem {
  str: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

/** A rectangle the page draws (cell fill, border line, underline…), in page units. */
export interface PdfBox {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface PdfPage {
  width: number;
  height: number;
  items: PdfItem[];
  boxes: PdfBox[];
}

const LINE_TOLERANCE = 2.5;

function joinFragments(parts: string[]): string {
  let out = "";
  for (const raw of parts) {
    const p = raw.trim();
    if (!p) continue;
    if (!out) out = p;
    else if (/[a-z][-‐]$/.test(out) && /^[a-z]/.test(p)) out = out + p; // "forty-" + "five"
    else out = `${out} ${p}`;
  }
  return out.replace(/\s+/g, " ").trim();
}

function groupLines(items: PdfItem[]): { y: number; text: string; size: number }[] {
  const sorted = [...items].sort((a, b) => b.y - a.y || a.x - b.x);
  const lines: { y: number; parts: PdfItem[] }[] = [];
  for (const it of sorted) {
    const line = lines.find((l) => Math.abs(l.y - it.y) <= LINE_TOLERANCE);
    if (line) line.parts.push(it);
    else lines.push({ y: it.y, parts: [it] });
  }
  return lines
    .sort((a, b) => b.y - a.y)
    .map((l) => ({
      y: l.y,
      size: Math.max(...l.parts.map((p) => p.h || 10)),
      text: joinFragments(l.parts.sort((a, b) => a.x - b.x).map((p) => p.str)),
    }))
    .filter((l) => l.text);
}

/** Lines of free text, with a blank line where the vertical gap shows a new paragraph. */
function plainLines(items: PdfItem[]): string[] {
  const lines = groupLines(items);
  const out: string[] = [];
  let prev: { y: number; size: number } | null = null;
  for (const l of lines) {
    if (prev && prev.y - l.y > Math.max(prev.size, l.size) * 1.75) out.push("");
    out.push(l.text);
    prev = l;
  }
  return out;
}

/** Paragraphs inside one table cell: wrapped lines are joined, bullets and labels stay separate. */
function cellParagraphs(items: PdfItem[]): string[] {
  const lines = plainLines(items);
  const paras: string[] = [];
  let buf: string[] = [];
  const flush = () => {
    if (buf.length) paras.push(joinFragments(buf));
    buf = [];
  };
  for (const l of lines) {
    if (!l) {
      flush();
      continue;
    }
    const prev = buf[buf.length - 1] ?? "";
    const startsNew =
      /^[-•–—*]\s/.test(l) || // bullet
      /^\d+[.)]\s/.test(l) || // numbered item
      /^[A-Z][\p{L} ]{1,30}:/u.test(l) || // "Pronunciation:", "Speaking:"
      /[?:]\s*$/.test(prev) || // a question or a label ended the previous line
      /[.!]\s*$/.test(prev);
    if (startsNew) flush();
    buf.push(l);
  }
  flush();
  return paras;
}

interface Rule {
  at: number;
  from: number;
  to: number;
}

function rulesFromBoxes(boxes: PdfBox[], page: { width: number; height: number }) {
  const h: Rule[] = [];
  const v: Rule[] = [];
  const pageArea = page.width * page.height;
  for (const b of boxes) {
    const w = b.x1 - b.x0;
    const ht = b.y1 - b.y0;
    if (!(w >= 0 && ht >= 0) || w * ht > pageArea * 0.5) continue;
    if (ht < 3 && w > 15) h.push({ at: (b.y0 + b.y1) / 2, from: b.x0, to: b.x1 });
    else if (w < 3 && ht > 6) v.push({ at: (b.x0 + b.x1) / 2, from: b.y0, to: b.y1 });
    else if (w >= 12 && ht >= 8) {
      h.push({ at: b.y0, from: b.x0, to: b.x1 }, { at: b.y1, from: b.x0, to: b.x1 });
      v.push({ at: b.x0, from: b.y0, to: b.y1 }, { at: b.x1, from: b.y0, to: b.y1 });
    }
  }
  return { h, v };
}

function cellFor(px: number, py: number, rules: { h: Rule[]; v: Rule[] }): PdfBox | null {
  const T = 1.5;
  let top = Infinity;
  let bottom = -Infinity;
  let left = -Infinity;
  let right = Infinity;
  for (const r of rules.h) {
    if (px < r.from - T || px > r.to + T) continue;
    if (r.at > py && r.at < top) top = r.at;
    if (r.at < py && r.at > bottom) bottom = r.at;
  }
  for (const r of rules.v) {
    if (py < r.from - T || py > r.to + T) continue;
    if (r.at < px && r.at > left) left = r.at;
    if (r.at > px && r.at < right) right = r.at;
  }
  if (![top, bottom, left, right].every(Number.isFinite)) return null;
  if (top - bottom < 6 || right - left < 10) return null;
  return { x0: left, y0: bottom, x1: right, y1: top };
}

interface Block {
  top: number;
  lines: string[];
}

interface HeaderCol {
  x0: number;
  x1: number;
  label: string;
}

const TITLE_COLUMN = /^(unit|lesson|topic|chapter|module|theme|title|bài|chủ đề)\b/i;

function looksLikeHeaderRow(cells: { box: PdfBox; items: PdfItem[] }[]): HeaderCol[] | null {
  if (cells.length < 3) return null;
  const cols: HeaderCol[] = [];
  for (const c of cells) {
    const paras = cellParagraphs(c.items);
    const text = paras.join(" ").trim();
    if (paras.length > 2 || !text || text.length > 40 || /^\d+$/.test(text) || /[?.!]$/.test(text)) return null;
    cols.push({ x0: c.box.x0, x1: c.box.x1, label: text.replace(/[:：]\s*$/, "") });
  }
  return cols.sort((a, b) => a.x0 - b.x0);
}

function headerFor(box: PdfBox, header: HeaderCol[] | null): string | null {
  if (!header) return null;
  let best: HeaderCol | null = null;
  let bestOverlap = 0;
  for (const h of header) {
    const overlap = Math.min(box.x1, h.x1) - Math.max(box.x0, h.x0);
    if (overlap > bestOverlap) {
      best = h;
      bestOverlap = overlap;
    }
  }
  return best && bestOverlap > (box.x1 - box.x0) * 0.5 ? best.label : null;
}

function tableBlocks(cells: Map<string, { box: PdfBox; items: PdfItem[] }>, state: { header: HeaderCol[] | null }): Block[] {
  // Rows: cells that start inside an open row (merged cells span sub-rows) join it.
  const sorted = [...cells.values()].sort((a, b) => b.box.y1 - a.box.y1 || a.box.x0 - b.box.x0);
  const rows: { top: number; bottom: number; cells: typeof sorted }[] = [];
  for (const c of sorted) {
    const row = rows[rows.length - 1];
    if (row && c.box.y1 > row.bottom + 2) {
      row.bottom = Math.min(row.bottom, c.box.y0);
      row.cells.push(c);
    } else {
      rows.push({ top: c.box.y1, bottom: c.box.y0, cells: [c] });
    }
  }
  const blocks: Block[] = [];
  for (const row of rows) {
    const cellsInRow = row.cells.sort((a, b) => a.box.x0 - b.box.x0 || b.box.y1 - a.box.y1);
    const header = looksLikeHeaderRow(cellsInRow);
    if (header) {
      state.header = header; // A header row names the columns below it (and on the next pages).
      continue;
    }
    const lines: string[] = [];
    for (const c of cellsInRow) {
      const paras = cellParagraphs(c.items);
      if (!paras.length || paras.every((p) => /^\d+$/.test(p))) continue; // Week / period numbers
      const label = headerFor(c.box, state.header);
      if (!label || TITLE_COLUMN.test(label)) lines.push(label && TITLE_COLUMN.test(label) ? paras.join(" ") : "", ...(label ? [] : paras));
      else lines.push(`${label}:`, ...paras);
    }
    blocks.push({ top: row.top, lines: [...lines.filter((l, i) => l || i > 0), ""] });
  }
  return blocks;
}

function boilerplate(pages: PdfPage[]): Set<string> {
  if (pages.length < 2) return new Set();
  const counts = new Map<string, number>();
  for (const p of pages) {
    const seen = new Set(
      p.items
        .filter((i) => i.y > p.height * 0.9 || i.y < p.height * 0.08) // header and footer bands only
        .map((i) => i.str.trim().replace(/\d+/g, "#"))
        .filter(Boolean),
    );
    seen.forEach((s) => counts.set(s, (counts.get(s) ?? 0) + 1));
  }
  const limit = Math.max(2, Math.ceil(pages.length * 0.6));
  return new Set([...counts].filter(([, n]) => n >= limit).map(([s]) => s));
}

export function layoutPdfPages(pages: PdfPage[]): string {
  const boiler = boilerplate(pages);
  const out: string[] = [];
  const tableState: { header: HeaderCol[] | null } = { header: null };

  for (const page of pages) {
    const items = page.items.filter((i) => {
      const s = i.str.trim();
      if (!s) return false;
      const inBand = i.y > page.height * 0.9 || i.y < page.height * 0.08;
      return !(inBand && boiler.has(s.replace(/\d+/g, "#")));
    });
    if (!items.length) continue;

    const rules = rulesFromBoxes(page.boxes, page);
    const cells = new Map<string, { box: PdfBox; items: PdfItem[] }>();
    const loose: PdfItem[] = [];
    for (const it of items) {
      const box = cellFor(it.x + Math.min(2, it.w / 2), it.y + Math.min(2, it.h / 3), rules);
      if (!box) {
        loose.push(it);
        continue;
      }
      const key = [box.x0, box.y0, box.x1, box.y1].map((n) => Math.round(n)).join(",");
      const cell = cells.get(key) ?? { box, items: [] };
      cell.items.push(it);
      cells.set(key, cell);
    }

    const useTable = cells.size >= 4 && items.length - loose.length >= items.length * 0.4;
    if (!useTable) {
      out.push(...plainLines(items), "");
      continue;
    }

    const blocks: Block[] = tableBlocks(cells, tableState);
    // Free text around the table (titles, notes) keeps its place on the page.
    let chunk: PdfItem[] = [];
    const flushLoose = () => {
      if (chunk.length) blocks.push({ top: Math.max(...chunk.map((c) => c.y)), lines: [...plainLines(chunk), ""] });
      chunk = [];
    };
    const tableTops = blocks.map((b) => b.top);
    [...loose]
      .sort((a, b) => b.y - a.y)
      .forEach((it, i, arr) => {
        const prev = arr[i - 1];
        const crossesTable = prev && tableTops.some((t) => t < prev.y && t > it.y);
        if (crossesTable) flushLoose();
        chunk.push(it);
      });
    flushLoose();
    blocks.sort((a, b) => b.top - a.top).forEach((b) => out.push(...b.lines));
  }

  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}
