/**
 * Asks the app's /api/generate-questions route to write questions with AI.
 * Returns null when no AI key is set up (or the service fails), so the caller
 * falls back to the built-in generator. Lessons are sent in small batches.
 */
import type { PlayableQuestion } from "@/lib/types";
import type { LessonSection } from "./parse";

const ENDPOINT = "/api/generate-questions";
const BATCH = 5;

let status: Promise<boolean> | null = null;

export function aiConfigured(): Promise<boolean> {
  if (!status) {
    status = fetch(ENDPOINT, { method: "GET", cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { configured: false }))
      .then((d: { configured?: boolean }) => !!d.configured)
      .catch(() => false);
  }
  return status;
}

export interface AiResult {
  bySection: Map<string, PlayableQuestion[]>;
  engine: string;
  failed: string[];
}

export async function generateWithAI(sections: LessonSection[], perSection: number, title: string, onProgress?: (done: number, total: number) => void): Promise<AiResult | null> {
  if (!(await aiConfigured())) return null;
  const batches: LessonSection[][] = [];
  for (let i = 0; i < sections.length; i += BATCH) batches.push(sections.slice(i, i + BATCH));
  const bySection = new Map<string, PlayableQuestion[]>();
  const failed: string[] = [];
  let engine = "ai";
  let done = 0;
  onProgress?.(0, sections.length);

  const run = async (batch: LessonSection[]) => {
    try {
      const res = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title,
          perSection,
          sections: batch.map((s) => ({
            id: s.id,
            title: s.title,
            topic: s.topic,
            terms: s.terms.map((t) => ({ term: t.term, meaning: t.meaning })),
            patterns: s.patterns,
            qa: s.qa,
          })),
        }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as { engine?: string; sections?: Array<{ id: string; questions: PlayableQuestion[] }> };
      if (data.engine) engine = data.engine;
      for (const s of batch) {
        const got = data.sections?.find((x) => x.id === s.id)?.questions ?? [];
        if (got.length) bySection.set(s.id, got);
        else failed.push(s.id);
      }
    } catch {
      failed.push(...batch.map((s) => s.id));
    } finally {
      done += batch.length;
      onProgress?.(done, sections.length);
    }
  };

  // Two batches at a time keeps it quick without hammering the service.
  for (let i = 0; i < batches.length; i += 2) await Promise.all(batches.slice(i, i + 2).map(run));
  return bySection.size ? { bySection, engine, failed } : null;
}
