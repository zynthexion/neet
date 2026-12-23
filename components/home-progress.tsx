"use client";

import Link from "next/link";
import { useSavedLesson } from "@/components/lesson-status";
import { isPassed, type Timings } from "@/lib/lesson";
import { cn } from "@/lib/utils";

type Props = {
  week: { minutes: number; days: number };
  test: { marks: number; maxMarks: number; accuracy: string };
  lesson: { id: string; parts: number; timings: Timings };
  /** The Ask a doubt bar, which sits in the same row on wide screens. */
  children: React.ReactNode;
};

// Each tile is one row: what it is on the left, the number on the right.
const tile =
  "lift grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-0.5 rounded-2xl border border-line bg-card px-4 py-3 hover:border-ink/40 focus-visible:outline-3 focus-visible:outline-ring";
const big = "col-start-2 row-span-2 row-start-1 font-heading text-[1.5rem] leading-none font-semibold md:text-[1.75rem]";
const note = "text-small text-muted-foreground";

/** A glance at progress on Home. The week and the test are sample data; the lesson is read from this laptop. */
export function HomeProgress({ week, test, lesson, children }: Props) {
  const saved = useSavedLesson(lesson.id, lesson.timings);
  const heard = saved ? Array.from({ length: lesson.parts }, (_, i) => isPassed(saved.progress, i)).filter(Boolean).length : 0;

  return (
    <section aria-labelledby="home-progress" className="flex flex-col gap-3">
      <h2 id="home-progress" className="font-heading text-h2 font-semibold lg:sr-only">
        How it&rsquo;s going
      </h2>
      <div className="grid gap-2.5 sm:grid-cols-2 sm:gap-3 lg:grid-cols-4">
        <Link href="/report" className={tile} data-testid="home-week">
          <span className={note}>This week</span>
          <span className={big}>{week.minutes} min</span>
          <span className={note}>On {week.days} of 7 days</span>
        </Link>
        <Link href="/test/report" className={tile} data-testid="home-test">
          <span className={note}>Last chapter test</span>
          <span className={big}>
            {test.marks < 0 ? `−${-test.marks}` : test.marks} of {test.maxMarks}
          </span>
          <span className={note}>Accuracy {test.accuracy}</span>
        </Link>
        <Link href="/progress" className={cn(tile, "border-bio/25")} data-testid="home-lesson">
          <span className={note}>Cell lesson</span>
          <span className={big}>
            {heard} of {lesson.parts}
          </span>
          <span className={note}>Parts done here</span>
        </Link>
        {children}
      </div>
    </section>
  );
}
