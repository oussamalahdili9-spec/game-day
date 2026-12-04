import { CheckCircle2, Quote } from "lucide-react";
import { BRAND_NAME, TESTIMONIAL } from "@/lib/config";

const tiles = [
  { n: 1, tone: "bg-white/95 text-brand-700" },
  { n: 2, tone: "bg-coral-500 text-white" },
  { n: 3, tone: "bg-emerald-400 text-white" },
  { n: 4, tone: "bg-amber-300 text-ink" },
  { n: 5, tone: "bg-sky-400 text-white" },
  { n: 6, tone: "bg-white/25 text-white/70" },
];

export function AuthBrandPanel() {
  return (
    <aside className="relative hidden overflow-hidden bg-brand-600 lg:flex lg:flex-col lg:justify-between lg:gap-10 lg:p-12 xl:p-16">
      <div className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-brand-500" aria-hidden="true" />
      <div className="pointer-events-none absolute -bottom-32 -left-20 size-96 rounded-full bg-brand-700" aria-hidden="true" />

      <div className="relative">
        <h2 className="max-w-md text-4xl font-black leading-tight text-white xl:text-5xl">One question set. Every game your class loves.</h2>
        <p className="mt-4 max-w-md text-lg text-brand-100">
          Build your questions once in {BRAND_NAME}, then play them on the projector in any mode.
        </p>
      </div>

      <div className="relative mx-auto w-full max-w-md rotate-[-2deg] rounded-[28px] bg-ink p-2.5 shadow-lift" aria-hidden="true">
        <div className="rounded-[20px] bg-brand-900 p-5">
          <div className="mb-4 flex items-center gap-2">
            <span className="rounded-xl bg-brand-500 px-3 py-1 font-display text-sm font-black text-white">Rockets 45</span>
            <span className="rounded-xl bg-coral-500 px-3 py-1 font-display text-sm font-black text-white">Comets 30</span>
            <span className="ml-auto rounded-full bg-white/10 px-2.5 py-1 text-xs font-bold text-white">Classic Tile Grid</span>
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            {tiles.map((t) => (
              <span key={t.n} className={`grid aspect-[4/3] place-items-center rounded-xl font-display text-2xl font-black ${t.tone}`}>
                {t.n}
              </span>
            ))}
          </div>
        </div>
      </div>

      {TESTIMONIAL ? (
        <figure className="relative rounded-3xl bg-white/10 p-6 text-white ring-1 ring-white/15 backdrop-blur">
          <Quote className="size-7 text-amber-300" aria-hidden="true" />
          <blockquote className="mt-3 text-lg font-semibold leading-relaxed">{TESTIMONIAL.quote}</blockquote>
          <figcaption className="mt-4 text-sm text-brand-100">
            <span className="font-bold text-white">{TESTIMONIAL.name}</span>, {TESTIMONIAL.role}
          </figcaption>
        </figure>
      ) : (
        <ul className="relative grid gap-3 rounded-3xl bg-white/10 p-6 text-white ring-1 ring-white/15">
          {[
            "No student phones, tablets or logins",
            "Paste your questions or start from the library",
            "Works on any projector or smartboard",
          ].map((t) => (
            <li key={t} className="flex items-center gap-3 font-semibold">
              <CheckCircle2 className="size-5 shrink-0 text-emerald-300" aria-hidden="true" />
              {t}
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}
