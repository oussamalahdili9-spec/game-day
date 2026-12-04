import { BookOpen, Calculator, FlaskConical, Images, Languages, Play } from "lucide-react";
import Link from "next/link";
import { ACCENTS } from "@/lib/accents";
import { SAMPLE_SETS } from "@/lib/sample-sets";
import { cn, plural } from "@/lib/utils";

const SUBJECT_ICON = { English: Languages, Maths: Calculator, Science: FlaskConical } as const;

export function Library() {
  return (
    <section id="library" className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div className="max-w-2xl">
          <p className="font-display text-sm font-black uppercase tracking-wider text-brand-600">Library</p>
          <h2 className="mt-2 text-4xl font-black tracking-tight text-ink sm:text-5xl">Start from a ready-made set</h2>
          <p className="mt-4 text-lg text-ink-soft">
            Public community games are free for everyone. Open one, play it right away, or copy it into your account and
            make it your own.
          </p>
        </div>
      </div>
      <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {SAMPLE_SETS.map((set) => {
          const a = ACCENTS[set.accent];
          const pictures = set.questions.filter((x) => x.media).length;
          const Icon = pictures ? Images : (SUBJECT_ICON[set.subject as keyof typeof SUBJECT_ICON] ?? BookOpen);
          return (
            <Link
              key={set.id}
              href={`/play/${set.id}`}
              className="group flex flex-col gap-4 rounded-3xl bg-white p-6 shadow-card ring-1 ring-slate-200/70 transition hover:-translate-y-1 hover:shadow-lift focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-300"
            >
              <span className={cn("grid size-12 place-items-center rounded-2xl text-white", a.solid)}>
                <Icon className="size-6" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-lg font-black leading-snug text-ink">{set.title}</h3>
                <p className="mt-1 text-sm font-semibold text-ink-soft">
                  {set.grade} · {plural(set.questions.length, "question")}
                  {pictures > 0 && ` · ${plural(pictures, "picture")}`}
                </p>
              </div>
              <span className="mt-auto inline-flex items-center gap-2 font-display font-extrabold text-brand-600">
                <Play className="size-4 fill-current" aria-hidden="true" /> Play now
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
