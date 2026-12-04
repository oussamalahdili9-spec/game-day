import type { PdfBox, PdfItem, PdfPage } from "./layout";

/* Minimal shapes of the pdf.js API we use, so it can stay out of the main bundle. */
interface PdfTextItem {
  str?: string;
  transform?: number[];
  width?: number;
  height?: number;
}
interface PdfPageProxy {
  view: number[];
  getTextContent(): Promise<{ items: PdfTextItem[] }>;
  getOperatorList(): Promise<{ fnArray: number[]; argsArray: unknown[] }>;
}
interface PdfDocProxy {
  numPages: number;
  getPage(n: number): Promise<PdfPageProxy>;
  destroy?: () => Promise<void> | void;
}
export interface PdfJsModule {
  OPS: Record<string, number>;
  getDocument(src: { data: Uint8Array; isEvalSupported?: boolean; disableFontFace?: boolean }): { promise: Promise<PdfDocProxy> };
}

export const MAX_PDF_PAGES = 80;

type Matrix = [number, number, number, number, number, number];
const IDENTITY: Matrix = [1, 0, 0, 1, 0, 0];

function multiply(m: Matrix, n: Matrix): Matrix {
  return [
    m[0] * n[0] + m[2] * n[1],
    m[1] * n[0] + m[3] * n[1],
    m[0] * n[2] + m[2] * n[3],
    m[1] * n[2] + m[3] * n[3],
    m[0] * n[4] + m[2] * n[5] + m[4],
    m[1] * n[4] + m[3] * n[5] + m[5],
  ];
}

function isBox(v: unknown): v is ArrayLike<number> {
  return !!v && typeof v === "object" && "length" in v && (v as ArrayLike<number>).length === 4 && Number.isFinite((v as ArrayLike<number>)[0]);
}

/** Rectangles the page paints (table cell fills and border lines), in page units. */
async function pageBoxes(page: PdfPageProxy, OPS: Record<string, number>): Promise<PdfBox[]> {
  const { fnArray, argsArray } = await page.getOperatorList();
  const boxes: PdfBox[] = [];
  const stack: Matrix[] = [];
  let ctm: Matrix = IDENTITY;
  for (let i = 0; i < fnArray.length; i++) {
    const fn = fnArray[i];
    const args = argsArray[i] as unknown[] | null;
    if (fn === OPS.save) stack.push(ctm);
    else if (fn === OPS.restore) ctm = stack.pop() ?? IDENTITY;
    else if (fn === OPS.transform && args && args.length === 6) ctm = multiply(ctm, args as unknown as Matrix);
    else if (fn === OPS.constructPath && args && args.length) {
      const mm = args[args.length - 1];
      if (!isBox(mm)) continue;
      const pts = [
        [mm[0], mm[1]],
        [mm[2], mm[3]],
        [mm[0], mm[3]],
        [mm[2], mm[1]],
      ].map(([x, y]) => [ctm[0] * x + ctm[2] * y + ctm[4], ctm[1] * x + ctm[3] * y + ctm[5]]);
      const xs = pts.map((p) => p[0]);
      const ys = pts.map((p) => p[1]);
      boxes.push({ x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) });
    }
    if (boxes.length > 4000) break;
  }
  return boxes;
}

export async function readPdfPages(pdfjs: PdfJsModule, data: Uint8Array): Promise<{ pages: PdfPage[]; totalPages: number }> {
  const doc = await pdfjs.getDocument({ data, isEvalSupported: false, disableFontFace: true }).promise;
  const pages: PdfPage[] = [];
  const count = Math.min(doc.numPages, MAX_PDF_PAGES);
  for (let n = 1; n <= count; n++) {
    const page = await doc.getPage(n);
    const [x0, y0, x1, y1] = page.view;
    const text = await page.getTextContent();
    const items: PdfItem[] = text.items
      .filter((i) => typeof i.str === "string" && i.transform)
      .map((i) => {
        const t = i.transform as number[];
        return { str: i.str as string, x: t[4] - x0, y: t[5] - y0, w: i.width ?? 0, h: i.height || Math.hypot(t[2], t[3]) || 10 };
      });
    let boxes: PdfBox[] = [];
    try {
      boxes = (await pageBoxes(page, pdfjs.OPS)).map((b) => ({ x0: b.x0 - x0, y0: b.y0 - y0, x1: b.x1 - x0, y1: b.y1 - y0 }));
    } catch {
      boxes = []; // Text-only reading still works without the drawing information.
    }
    pages.push({ width: x1 - x0, height: y1 - y0, items, boxes });
  }
  await doc.destroy?.();
  return { pages, totalPages: doc.numPages };
}
