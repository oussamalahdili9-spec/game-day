import { LayoutGrid, MonitorPlay, PencilLine, Users, WandSparkles } from "lucide-react";

const steps = [
  {
    title: "Enter or AI-generate questions",
    text: "Type them in, paste a list as question | answer, or let the AI Question Generator draft a set from a topic.",
    icon: PencilLine,
    tone: "bg-brand-600",
    visual: (
      <div className="flex flex-col gap-1.5">
        {["What do bees make? | Honey", "Plural of mouse? | Mice"].map((l) => (
          <span key={l} className="truncate rounded-lg bg-white px-3 py-1.5 font-mono text-xs text-ink ring-1 ring-slate-200">
            {l}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5 self-start rounded-lg bg-brand-50 px-3 py-1.5 text-xs font-bold text-brand-700">
          <WandSparkles className="size-3.5" aria-hidden="true" /> Generate 10 more
        </span>
      </div>
    ),
  },
  {
    title: "Pick any game mode",
    text: "Switch the same set between Classic Grid, Tug of War, Mystery Box and the Pro modes in one click.",
    icon: LayoutGrid,
    tone: "bg-emerald-500",
    visual: (
      <div className="flex flex-wrap gap-1.5">
        {["Classic Grid", "Tug of War", "Mystery Box", "Bomb Defusal"].map((m, i) => (
          <span
            key={m}
            className={
              i === 1
                ? "rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-white"
                : "rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-ink ring-1 ring-slate-200"
            }
          >
            {m}
          </span>
        ))}
      </div>
    ),
  },
  {
    title: "Project on the board and play in teams",
    text: "Split the class into teams. You run the game from your laptop and everyone plays together on one screen.",
    icon: MonitorPlay,
    tone: "bg-coral-500",
    visual: (
      <div className="flex items-center gap-3">
        <span className="grid h-12 w-20 place-items-center rounded-lg bg-ink text-[10px] font-bold text-white">PROJECTOR</span>
        <Users className="size-8 text-coral-500" aria-hidden="true" />
        <span className="text-xs font-bold text-ink-soft">2 to 8 teams</span>
      </div>
    ),
  },
];

export function HowItWorks() {
  return (
    <section className="bg-white py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="max-w-2xl">
          <p className="font-display text-sm font-black uppercase tracking-wider text-brand-600">How it works</p>
          <h2 className="mt-2 text-4xl font-black tracking-tight text-ink sm:text-5xl">From lesson plan to game in three steps</h2>
        </div>
        <div className="relative mt-14">
          <div className="absolute left-0 right-0 top-[54px] hidden h-1 rounded-full bg-[repeating-linear-gradient(90deg,var(--color-slate-300)_0_14px,transparent_14px_24px)] lg:block" aria-hidden="true" />
        <ol className="relative grid gap-6 lg:grid-cols-3">
          {steps.map((s, i) => {
            const Icon = s.icon;
            return (
              <li key={s.title} className="relative flex flex-col gap-4 rounded-3xl bg-slate-50 p-6 ring-1 ring-slate-200/70">
                <div className="flex items-center gap-3">
                  <span className={`grid size-14 place-items-center rounded-2xl text-white shadow-card ${s.tone}`}>
                    <Icon className="size-7" aria-hidden="true" />
                  </span>
                  <span className="font-display text-sm font-black text-ink-soft">Step {i + 1}</span>
                </div>
                <h3 className="text-2xl font-black leading-tight text-ink">{s.title}</h3>
                <p className="text-ink-soft">{s.text}</p>
                <div className="mt-auto rounded-2xl bg-slate-100/80 p-4">{s.visual}</div>
              </li>
            );
          })}
        </ol>
        </div>
      </div>
    </section>
  );
}
