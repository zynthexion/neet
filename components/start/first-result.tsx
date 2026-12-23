"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { GoTo, heading, lead, card, small } from "@/components/sample-screen";
import { SampleLabel } from "@/components/sample-label";
import { StudyPlanner } from "@/components/study-planner";
import { useFirstScore, type FirstSample } from "@/components/start/use-first-score";
import { FILLED, type ChapterArea, type FirstScore } from "@/lib/first-test";
import { percent, type Outcome, type TestQuestion } from "@/lib/test";
import { TONE, tone } from "@/lib/subject-tone";
import { cn } from "@/lib/utils";

type Props = {
  all: TestQuestion[];
  sample: FirstSample;
  stages: { id: string; name: string }[];
  name: string;
  presenter: boolean;
};

/** The weakest chapters shown here; the roadmap has the rest. */
const SHOWN = 5;
const listTitle = "font-heading text-h2 font-semibold";
const signed = (n: number) => (n < 0 ? `−${-n}` : String(n));

/** The first test's result: the 55 sample answers and this tab's own 5; or, before any test, Meera's (sample data). */
export function FirstResult({ all, sample, stages, name, presenter }: Props) {
  const first = useFirstScore(all, sample, presenter);
  if (first === null) return null;
  const isSample = !first.own;
  const s = first.own ?? first.meera;
  const stage = stages.find((x) => x.id === (isSample ? sample.choice.stage : first.picked.stage)) ?? stages[0];
  const who = isSample ? name : "You";
  const top = s.improve[0];

  return (
    <div className="enter grid flex-1 gap-6 lg:grid-cols-2 lg:gap-12">
      <section className="flex flex-col gap-5">
        <div className="self-start">
          <SampleLabel />
        </div>
        <h1 className={heading}>{top ? `Start with ${top.chapter}.` : "A strong start."}</h1>
        <p className={lead} data-testid="first-summary">
          {who} scored {signed(s.marks)} of {s.maxMarks}: {s.right} right, {s.wrong} wrong, {s.skipped} left blank. Accuracy {percent(s.accuracy)}.
          Stage: {stage.name}.
        </p>
        <p className="text-body text-pretty text-muted-foreground">
          The chapters with the most misses come first in the roadmap. One test can&rsquo;t predict an exam mark, so we don&rsquo;t.
        </p>
        <GoTo href="/roadmap">See my roadmap</GoTo>
        <AnswerGrid grid={s.grid} isSample={isSample} />
      </section>
      <div className="flex flex-col gap-4">
        {s.improve.length > 0 && (
          <section className={cn(card, "flex flex-col gap-4")}>
            <h2 className={listTitle}>Areas to improve</h2>
            <p className={small}>Weakest first. Each chapter opens with what to do next.</p>
            <ul className="flex flex-col gap-5" data-testid="first-weak">
              {s.improve.slice(0, SHOWN).map((a) => (
                <Area key={a.chapter} area={a} next={s.next.filter((n) => n.chapter === a.chapter && n.slide)} />
              ))}
            </ul>
            {s.improve.length > SHOWN && (
              <p className={small}>
                {s.improve.length - SHOWN} more {s.improve.length - SHOWN === 1 ? "chapter" : "chapters"} to work on, in order on the{" "}
                <Link href="/roadmap" className="font-semibold text-foreground underline underline-offset-4">
                  roadmap
                </Link>
                .
              </p>
            )}
          </section>
        )}
        {s.strong.length > 0 && (
          <section className={cn(card, "flex flex-col gap-4")}>
            <h2 className={listTitle}>Going well</h2>
            <ul className="flex flex-col gap-3" data-testid="first-strong">
              {s.strong.map((a) => (
                <li key={a.chapter} className="flex items-baseline justify-between gap-4">
                  <Link href={`/chapter/${a.slug}`} className="text-body font-semibold underline-offset-4 hover:underline">
                    {a.chapter}
                  </Link>
                  <span className={cn(small, "shrink-0")}>
                    {a.right} of {a.asked} right
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
      <div className="lg:col-span-2">
        <StudyPlanner first={s.improve.slice(0, 3).map((a) => a.chapter)} />
      </div>
    </div>
  );
}

/** One chapter to improve: how it went, and the way into it. */
function Area({ area, next }: { area: ChapterArea; next: FirstScore["next"] }) {
  const t = TONE[tone(area.subject)];
  const parts = [`${area.right} of ${area.asked} right`, area.wrong && `${area.wrong} wrong`, area.skipped && `${area.skipped} left blank`].filter(Boolean);
  return (
    <li className="flex flex-col gap-2" data-area={area.chapter}>
      <div className="flex flex-wrap items-center gap-2">
        <span className={cn("rounded-full px-2.5 py-0.5 text-small font-semibold", t.wash, t.text)}>{area.subject}</span>
        <span className="text-body leading-tight font-semibold md:text-[1.1875rem]">{area.chapter}</span>
      </div>
      <div aria-hidden className="h-2 overflow-hidden rounded-full bg-chem-wash">
        <div className="fill-x h-full rounded-full bg-chem" style={{ width: `${area.share * 100}%` }} />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <span className={small}>{parts.join(", ")}</span>
        <Link
          href={`/chapter/${area.slug}`}
          className="flex items-center gap-1 rounded-sm text-body font-semibold text-ink underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-ring"
        >
          Go to chapter <ArrowRight aria-hidden className="size-4" />
        </Link>
      </div>
      {next.length > 0 && (
        <ul className="flex flex-col gap-1.5 rounded-xl bg-ink-wash/60 px-3 py-2.5">
          {next.map((n) => (
            <li key={n.topic} className="flex flex-wrap items-center justify-between gap-x-3 text-small md:text-body">
              <span>
                {n.topic}: {n.missed} of {n.asked} missed
              </span>
              <Link href={`/test/revise?slide=${n.slide}&from=result`} className="font-semibold text-ink underline underline-offset-4">
                Revise this slide
              </Link>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

const CELL: Record<Outcome, string> = {
  correct: "border-bio bg-bio text-white",
  wrong: "border-chem bg-chem text-white",
  unattempted: "border-line bg-card text-muted-foreground",
};
const WORD: Record<Outcome, string> = { correct: "right", wrong: "wrong", unattempted: "left blank" };

/** All 60 answers at a glance. */
function AnswerGrid({ grid, isSample }: { grid: FirstScore["grid"]; isSample: boolean }) {
  return (
    <section className={cn(card, "flex flex-col gap-3")} aria-labelledby="grid-h">
      <h2 id="grid-h" className={listTitle}>
        Every answer
      </h2>
      <ol className="grid grid-cols-10 gap-1.5" data-testid="first-grid">
        {grid.map((c) => (
          <li
            key={c.n}
            data-outcome={c.outcome}
            aria-label={`Question ${c.n}, ${c.chapter}: ${WORD[c.outcome]}`}
            className={cn("relative grid aspect-square place-items-center rounded-md border-2 font-heading text-small font-semibold", CELL[c.outcome])}
          >
            <span aria-hidden>{c.n}</span>
            {c.live && <span aria-hidden className="absolute -top-1 -right-1 size-2.5 rounded-full border-2 border-card bg-ink" />}
          </li>
        ))}
      </ol>
      <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-small text-muted-foreground">
        <li className="flex items-center gap-1.5"><span aria-hidden className="size-3.5 rounded bg-bio" /> Right</li>
        <li className="flex items-center gap-1.5"><span aria-hidden className="size-3.5 rounded bg-chem" /> Wrong</li>
        <li className="flex items-center gap-1.5"><span aria-hidden className="size-3.5 rounded border-2 border-line" /> Left blank</li>
        <li className="flex items-center gap-1.5"><span aria-hidden className="size-2.5 rounded-full bg-ink" /> {isSample ? "Answered in the test" : "Answered just now"}</li>
      </ul>
      <p className={small}>Questions 1 to {FILLED} are sample answers, filled in for the demo.</p>
    </section>
  );
}
