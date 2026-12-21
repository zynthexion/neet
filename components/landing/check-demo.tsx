"use client";

import { useState } from "react";
import { ArrowRight, Check, Lock } from "lucide-react";
import { useInView } from "@/components/landing/use-in-view";
import { cn } from "@/lib/utils";

type Q = { question: string; options: string[]; answer: number };

/** Two small cards: the check that unlocks Next, and "I know this" on a locked slide. */
export function CheckDemo({ check, skip }: { check: Q; skip: Q }) {
  const [ref, seen] = useInView<HTMLDivElement>();
  return (
    <div ref={ref} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
      <Card
        testId="check-demo"
        title="End of the topic"
        q={check}
        seen={seen}
        locked="Next"
        unlocked="Next topic"
        right="Correct! On to the next topic."
      />
      <Card
        testId="skip-demo"
        title="I know this"
        q={skip}
        seen={seen}
        locked="Locked slide"
        unlocked="Slide unlocked"
        right="You know it. Slide unlocked."
        start="I know this"
      />
    </div>
  );
}

type CardProps = {
  testId: string;
  title: string;
  q: Q;
  seen: boolean;
  locked: string;
  unlocked: string;
  right: string;
  /** A button to tap before the question shows. */
  start?: string;
};

function Card({ testId, title, q, seen, locked, unlocked, right, start }: CardProps) {
  const [open, setOpen] = useState(!start);
  const [chosen, setChosen] = useState<number | null>(null);
  const correct = chosen === q.answer;

  return (
    <div data-testid={testId} data-unlocked={correct} className="flex flex-col gap-4 rounded-[20px] border border-line bg-card p-5 shadow-lift md:p-6">
      <div className="flex items-center gap-3">
        <div aria-hidden className="flex flex-1 gap-1.5">
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className={cn(
                "h-2 flex-1 overflow-hidden rounded-full bg-bio-wash",
                seen && (i < 2 || (i === 2 && correct)) && "[&>span]:w-full",
                i === 3 && !correct && "border border-dashed border-bio/40 bg-transparent",
              )}
            >
              <span className={cn("block h-full w-0 rounded-full bg-bio", seen && "transition-[width] duration-700")} />
            </span>
          ))}
        </div>
        <p className="text-small font-semibold text-bio-deep">{title}</p>
      </div>

      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="lift self-start rounded-xl bg-ink-wash px-4 py-2.5 text-body font-semibold text-ink focus-visible:outline-3 focus-visible:outline-ring"
        >
          {start}
        </button>
      ) : (
        <fieldset className="nudge-in flex flex-col gap-2">
          <legend className="mb-2 text-body leading-snug font-semibold md:text-h2">{q.question}</legend>
          {q.options.map((option, i) => (
            <button
              key={option}
              type="button"
              disabled={correct}
              onClick={() => setChosen(i)}
              className={cn(
                "rounded-xl border border-line px-4 py-2.5 text-left text-body transition-colors hover:bg-ink-wash focus-visible:outline-3 focus-visible:outline-ring",
                chosen === i && i === q.answer && "border-bio bg-bio-wash font-semibold text-bio-deep",
                chosen === i && i !== q.answer && "border-chem/50 bg-chem-wash text-chem-deep",
              )}
            >
              {option}
            </button>
          ))}
          <p aria-live="polite" className={cn("min-h-[1.5em] text-small md:text-body", correct ? "font-semibold text-bio-deep" : "text-chem-deep")}>
            {chosen === null ? "" : correct ? right : "Not quite. Try another one."}
          </p>
        </fieldset>
      )}

      <p
        className={cn(
          "flex items-center gap-2 self-end rounded-xl px-4 py-2 text-small font-semibold md:text-body",
          correct ? "bg-ink text-white" : "bg-secondary text-muted-foreground",
        )}
      >
        {correct ? <Check aria-hidden className="size-4" /> : <Lock aria-hidden className="size-4" />}
        {correct ? unlocked : locked}
        {correct && <ArrowRight aria-hidden className="size-4" />}
      </p>
    </div>
  );
}
