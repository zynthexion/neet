"use client";

import { MessageCircleQuestion } from "lucide-react";
import { SampleLabel } from "@/components/sample-label";
import { useEffect, useState } from "react";
import { useInView, useReducedMotion } from "@/components/landing/use-in-view";
import { cn } from "@/lib/utils";

type Props = {
  name: string;
  week: {
    minutes: { day: string; minutes: number }[];
    lessons: { finished: number; planned: number };
    ask: { question: string; answer: string };
  };
};

/** A short version of the sample parent report. */
export function ParentDemo({ name, week }: Props) {
  const [ref, seen] = useInView<HTMLDivElement>();
  const most = Math.max(...week.minutes.map((m) => m.minutes));
  const total = week.minutes.reduce((a, m) => a + m.minutes, 0);
  const shown = useCountUp(total, seen);

  return (
    <div ref={ref} data-testid="parent-demo" className="flex flex-col gap-5 rounded-[20px] border border-line bg-card p-5 shadow-lift md:p-7">
      <div className="flex items-center justify-between gap-3">
        <p className="font-heading text-h2 font-semibold">{name}&rsquo;s week</p>
        <SampleLabel />
      </div>
      <div className="flex flex-col gap-2">
        <p className="text-small text-muted-foreground md:text-body">
          <span className="font-heading text-h1 font-semibold text-chem-deep" data-testid="parent-total">{shown}</span> minutes studied
        </p>
        <div className="flex h-28 items-end gap-2" aria-hidden>
          {week.minutes.map((m, i) => (
            <div key={m.day} className="flex flex-1 flex-col items-center gap-1">
              <div className="flex h-24 w-full items-end">
                <div
                  className={cn("w-full rounded-t-md bg-chem", seen ? "grow-y" : "invisible")}
                  style={{ height: `${Math.max(4, (m.minutes / most) * 100)}%`, ["--i" as string]: i, opacity: m.minutes ? 1 : 0.25 }}
                />
              </div>
              <span className="text-small text-muted-foreground">{m.day.slice(0, 1)}</span>
            </div>
          ))}
        </div>
      </div>
      <p className="text-body">
        <span className="font-semibold">
          {week.lessons.finished} of {week.lessons.planned}
        </span>{" "}
        planned lessons done
      </p>
      <div className="flex gap-3 rounded-xl bg-chem-wash p-4 text-chem-deep">
        <MessageCircleQuestion aria-hidden className="mt-0.5 size-5 shrink-0" />
        <div>
          <p className="text-small font-semibold">A question to ask {name}</p>
          <p className="text-body font-semibold">{week.ask.question}</p>
          <p className="text-small">Answer: {week.ask.answer}</p>
        </div>
      </div>
    </div>
  );
}

/** Counts up to the total once, when the card comes into view. With reduced motion it shows the total at once. */
function useCountUp(total: number, seen: boolean) {
  const still = useReducedMotion();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!seen || still) return;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 900);
      setN(Math.round(total * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [seen, still, total]);
  return still || !seen ? (still ? total : 0) : n;
}
