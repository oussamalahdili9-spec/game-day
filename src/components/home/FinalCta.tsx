import { Play, Zap } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";

export function FinalCta() {
  return (
    <section className="px-5 pb-24 sm:px-8">
      <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[36px] bg-ink px-8 py-16 text-center sm:px-16">
        <div className="pointer-events-none absolute inset-0 opacity-60" aria-hidden="true">
          <span className="absolute left-[8%] top-[18%] size-16 rotate-12 rounded-2xl bg-brand-600" />
          <span className="absolute left-[16%] bottom-[14%] size-10 -rotate-6 rounded-xl bg-coral-500" />
          <span className="absolute right-[10%] top-[22%] size-12 rotate-6 rounded-2xl bg-emerald-500" />
          <span className="absolute right-[18%] bottom-[16%] size-14 -rotate-12 rounded-2xl bg-amber-400" />
        </div>
        <h2 className="relative mx-auto max-w-3xl text-4xl font-black tracking-tight text-white sm:text-5xl">
          Your next lesson could be the one they talk about at lunch.
        </h2>
        <p className="relative mx-auto mt-4 max-w-xl text-lg text-slate-300">
          Make your first question set in a few minutes and play it in any mode.
        </p>
        <div className="relative mt-8 flex flex-wrap justify-center gap-3">
          <ButtonLink href="/signup" size="lg">
            <Zap className="size-5" aria-hidden="true" /> Create a Free Game
          </ButtonLink>
          <ButtonLink href="/play/demo" size="lg" variant="secondary">
            <Play className="size-5 fill-current" aria-hidden="true" /> Try Live Demo
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
