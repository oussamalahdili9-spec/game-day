/**
 * AI question writer for "Create from Lesson / Course".
 *
 * Off until you add a key in Vercel (Project → Settings → Environment Variables):
 *   ANTHROPIC_API_KEY  (Claude)   or   OPENAI_API_KEY  (OpenAI)
 *   AI_PROVIDER        optional: "anthropic" or "openai" when both keys are set
 *   AI_MODEL           optional: model name (default claude-sonnet-5-5 / gpt-5-mini)
 * With no key, this answers 501 and the app uses its built-in generator instead.
 */
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Provider = "anthropic" | "openai";

interface InSection {
  id: string;
  title: string;
  topic?: string;
  terms?: Array<{ term: string; meaning?: string }>;
  patterns?: Array<{ question: string; answer?: string }>;
  qa?: Array<{ prompt: string; answer: string }>;
}

function provider(): Provider | null {
  const wanted = process.env.AI_PROVIDER?.toLowerCase();
  if (wanted === "openai" && process.env.OPENAI_API_KEY) return "openai";
  if (wanted === "anthropic" && process.env.ANTHROPIC_API_KEY) return "anthropic";
  if (process.env.ANTHROPIC_API_KEY) return "anthropic";
  if (process.env.OPENAI_API_KEY) return "openai";
  return null;
}

// Light, best-effort protection so a public key isn't drained by one visitor.
const hits = new Map<string, number[]>();
function limited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > 12;
}

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

function sanitizeSections(raw: unknown): InSection[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 12) return null;
  return raw.map((s: Record<string, unknown>) => ({
    id: str(s.id, 40),
    title: str(s.title, 120),
    topic: str(s.topic, 120),
    terms: (Array.isArray(s.terms) ? s.terms : []).slice(0, 80).map((t: Record<string, unknown>) => ({ term: str(t.term, 60), meaning: str(t.meaning, 160) || undefined })),
    patterns: (Array.isArray(s.patterns) ? s.patterns : []).slice(0, 30).map((p: Record<string, unknown>) => ({ question: str(p.question, 200), answer: str(p.answer, 200) || undefined })),
    qa: (Array.isArray(s.qa) ? s.qa : []).slice(0, 60).map((q: Record<string, unknown>) => ({ prompt: str(q.prompt, 300), answer: str(q.answer, 200) })),
  }));
}

const SYSTEM = `You write quiz questions for teachers to play as whole-class team games on a projector.
Rules:
- Use only the vocabulary, sentence patterns and facts given for each lesson. Never invent facts.
- Each answer must be short (1–6 words) and clearly correct. One right answer per question.
- Match the level of the lesson: for young learners use simple English and short prompts.
- Mix question types: meaning, fill in the gap in a sentence, complete the dialogue, odd one out, category, spelling clues.
- No multiple-choice letters, no "all of the above", no questions that need a picture.
- Reply with JSON only, no other text, in exactly this shape:
{"sections":[{"id":"<lesson id>","questions":[{"prompt":"...","answer":"..."}]}]}`;

function userPrompt(sections: InSection[], perSection: number, title: string): string {
  return `Course or lesson: ${title || "Untitled"}
Write ${perSection} questions for each lesson below.

${JSON.stringify(sections)}`;
}

async function callAnthropic(system: string, user: string, model: string): Promise<string> {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": process.env.ANTHROPIC_API_KEY!,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({ model, max_tokens: 8000, system, messages: [{ role: "user", content: user }] }),
    signal: AbortSignal.timeout(55_000),
  });
  if (!res.ok) throw new Error(`Claude API error ${res.status}`);
  const data = (await res.json()) as { content?: Array<{ type: string; text?: string }> };
  return (data.content ?? []).map((c) => c.text ?? "").join("");
}

async function callOpenAI(system: string, user: string, model: string): Promise<string> {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
    body: JSON.stringify({
      model,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
    signal: AbortSignal.timeout(55_000),
  });
  if (!res.ok) throw new Error(`OpenAI API error ${res.status}`);
  const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
  return data.choices?.[0]?.message?.content ?? "";
}

function readJson(text: string): unknown {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("No JSON in the reply");
  return JSON.parse(text.slice(start, end + 1));
}

/** Lets the app know whether AI is switched on, without revealing anything else. */
export async function GET() {
  const p = provider();
  return NextResponse.json({ configured: !!p, provider: p });
}

export async function POST(req: Request) {
  const p = provider();
  if (!p) return NextResponse.json({ error: "not_configured" }, { status: 501 });

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (limited(ip)) return NextResponse.json({ error: "Too many requests. Try again in a minute." }, { status: 429 });

  const raw = await req.text();
  if (raw.length > 120_000) return NextResponse.json({ error: "Too much text in one request." }, { status: 413 });
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
  const sections = sanitizeSections(body.sections);
  if (!sections) return NextResponse.json({ error: "Send 1–12 lessons at a time." }, { status: 400 });
  const perSection = Math.min(30, Math.max(3, Number(body.perSection) || 10));
  const title = str(body.title, 120);

  const model = process.env.AI_MODEL || (p === "anthropic" ? "claude-sonnet-5-5" : "gpt-5-mini");
  try {
    const text = p === "anthropic" ? await callAnthropic(SYSTEM, userPrompt(sections, perSection, title), model) : await callOpenAI(SYSTEM, userPrompt(sections, perSection, title), model);
    const parsed = readJson(text) as { sections?: Array<{ id?: unknown; questions?: unknown }> };
    const ids = new Set(sections.map((s) => s.id));
    const out = (parsed.sections ?? [])
      .filter((s) => typeof s.id === "string" && ids.has(s.id))
      .map((s) => ({
        id: s.id as string,
        questions: (Array.isArray(s.questions) ? s.questions : [])
          .map((q: Record<string, unknown>) => ({ prompt: str(q.prompt, 300), answer: str(q.answer, 160) }))
          .filter((q) => q.prompt && q.answer)
          .slice(0, perSection),
      }));
    return NextResponse.json({ engine: p, model, sections: out });
  } catch (e) {
    console.error("[generate-questions]", e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "The AI service didn't answer. The built-in generator was used instead." }, { status: 502 });
  }
}
