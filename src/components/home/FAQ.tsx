"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { useId, useState } from "react";
import { BRAND_NAME, FREE_LAUNCH, LIMITS, PRICING } from "@/lib/config";
import { money } from "@/lib/utils";
import { cn } from "@/lib/utils";

const LAUNCH_FAQ = {
  q: "Is Pro really free right now?",
  a: `Yes. During our launch every teacher gets all Pro features for free: every game mode, unlimited question sets, the AI Question Generator and up to ${LIMITS.pro.teams} teams. No card is needed. After the launch, Pro will cost ${money(PRICING.proMonthly, PRICING.currency)} a month or ${money(PRICING.proYearly, PRICING.currency)} a year, and the Free plan stays free.`,
};

const BASE_FAQS = [
  {
    q: "Do my students need phones, tablets or logins?",
    a: `No. ${BRAND_NAME} is built for one shared screen. You run the game from your computer and project it, and students play in teams by talking and answering out loud.`,
  },
  {
    q: "Will it work with my projector or interactive whiteboard?",
    a: "Yes. Anything that shows your computer screen works: a projector, a smartboard or a big TV. The boards are designed to be read from the back of the room, and every button is large enough to tap on a touch screen.",
  },
  {
    q: "Can I use the same questions in every game mode?",
    a: "That's the whole idea. Create a question set once, then play it as a Classic Tile Grid on Monday and a Tug of War on Friday without retyping anything.",
  },
  {
    q: "Can I import questions I already have?",
    a: "Yes. Paste a list with one question per line as question | answer, and it becomes a set in seconds. Pro teachers can also generate questions with AI from a topic.",
  },
  {
    q: "How many teams can play at once?",
    a: `Free games support up to ${LIMITS.free.teams} teams. Pro games support up to ${LIMITS.pro.teams}, which suits big classes and school events.`,
  },
  {
    q: "Can I cancel Pro anytime?",
    a: "Yes. Cancel whenever you like and you'll keep Pro until the end of the period you've paid for. After that your account moves back to the Free plan and your question sets stay saved.",
  },
];

const FAQS = FREE_LAUNCH ? [LAUNCH_FAQ, ...BASE_FAQS] : BASE_FAQS;

export function FAQ() {
  const [open, setOpen] = useState<number | null>(0);
  const baseId = useId();

  return (
    <section id="faq" className="mx-auto max-w-4xl px-5 py-24 sm:px-8">
      <p className="font-display text-sm font-black uppercase tracking-wider text-brand-600">FAQ</p>
      <h2 className="mt-2 text-4xl font-black tracking-tight text-ink sm:text-5xl">Questions teachers ask</h2>
      <div className="mt-10 flex flex-col gap-3">
        {FAQS.map((item, i) => {
          const isOpen = open === i;
          const panelId = `${baseId}-panel-${i}`;
          const buttonId = `${baseId}-button-${i}`;
          return (
            <div key={item.q} className={cn("rounded-2xl bg-white ring-1 transition-shadow", isOpen ? "shadow-card ring-brand-200" : "ring-slate-200")}>
              <h3>
                <button
                  id={buttonId}
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpen(isOpen ? null : i)}
                  className="flex w-full items-center justify-between gap-4 rounded-2xl px-6 py-5 text-left font-display text-lg font-extrabold text-ink focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-300"
                >
                  {item.q}
                  <ChevronDown
                    className={cn("size-5 shrink-0 text-ink-soft transition-transform duration-200", isOpen && "rotate-180 text-brand-600")}
                    aria-hidden="true"
                  />
                </button>
              </h3>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    id={panelId}
                    role="region"
                    aria-labelledby={buttonId}
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.22 }}
                    className="overflow-hidden"
                  >
                    <p className="px-6 pb-6 text-[17px] leading-relaxed text-ink-soft">{item.a}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </section>
  );
}
