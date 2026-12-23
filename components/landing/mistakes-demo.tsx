"use client";

import { Check, RotateCcw, X } from "lucide-react";
import { useInView, useScript } from "@/components/landing/use-in-view";
import { cn } from "@/lib/utils";

type Props = { question: { question: string; options: string[]; answer: number } };

// Day 1 missed, day 3 missed again, day 7 right.
const GAPS = [1300, 1300, 1300];

/** One missed question coming back on later days until it is answered right. */
export function MistakesDemo({ question }: Props) {
  const [ref, seen] = useInView<HTMLDivElement>();
  const { step, done, replay } = useScript(GAPS, seen);
  const wrong = question.options.filter((_, i) => i !== question.answer);
  const days = [
    { day: "Monday", chosen: wrong[0], right: false },
    { day: "Wednesday", chosen: wrong[1] ?? wrong[0], right: false },
    { day: "Next Monday", chosen: question.options[question.answer], right: true },
  ];

  return (
    <div ref={ref} data-testid="mistakes-demo" data-step={step} className="flex flex-col gap-3">
      <p className="rounded-[20px] border border-line bg-card p-5 font-heading text-h2 leading-tight font-semibold shadow-lift">{question.question}</p>
      <ol className="flex flex-col gap-2">
        {days.map((d, i) => (
          <li
            key={d.day}
            className={cn(
              "grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-1 rounded-xl border px-4 py-3 sm:flex",
              i >= step && "invisible",
              i < step && "nudge-in",
              d.right ? "border-bio bg-bio-wash text-bio-deep" : "border-chem/40 bg-chem-wash text-chem-deep",
            )}
          >
            {d.right ? <Check aria-hidden className="size-5 shrink-0" /> : <X aria-hidden className="size-5 shrink-0" />}
            <span className="text-small font-semibold sm:w-28 sm:shrink-0">{d.day}</span>
            <span className="col-start-2 col-end-4 row-start-2 font-semibold sm:flex-1">{d.chosen}</span>
            <span className="text-right text-small sm:text-left">{d.right ? "Got it. Off the list." : "Comes back later"}</span>
          </li>
        ))}
      </ol>
      {done && (
        <button type="button" onClick={replay} className="flex items-center gap-1.5 self-end text-small font-semibold text-ink underline-offset-4 hover:underline md:text-body">
          <RotateCcw aria-hidden className="size-4" />
          Play again
        </button>
      )}
    </div>
  );
}
