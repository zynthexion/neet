import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { SampleLabel } from "@/components/sample-label";
import sample from "@/content/sample.json";
import { HOME } from "@/lib/routes";
import { percent } from "@/lib/test";
import { sampleLast } from "@/lib/test-bank";

const { student, week } = sample;

// Added up here, so the totals always match the bars.
const total = week.minutes.reduce((sum, d) => sum + d.minutes, 0);
const days = week.minutes.filter((d) => d.minutes).length;
const longest = Math.max(...week.minutes.map((d) => d.minutes));
const doubts = week.doubts.answered + week.doubts.teacher;

const facts: { name: string; value: string; dot?: string }[] = [
  { name: "Lessons finished", value: `${week.lessons.finished} of ${week.lessons.planned}` },
  {
    name: "Chapter test",
    value: `Cell: ${sampleLast.correct} of ${sampleLast.total} right, ${sampleLast.marks} of ${sampleLast.maxMarks} marks (accuracy ${percent(sampleLast.accuracy)})`,
  },
  {
    name: "Doubts asked",
    value: `${doubts} in all: ${week.doubts.answered} answered at once, ${week.doubts.teacher} sent to a subject teacher`,
  },
  { name: "Going well", value: week.goingWell, dot: "bg-bio" },
  { name: "Needs more time", value: week.needsTime, dot: "bg-chem" },
  { name: "Next week", value: week.next },
];

/** For a parent, who may not know any science, so it reads as sentences first. */
export default function ReportPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-6xl flex-col gap-6 px-5 py-4 md:gap-8 md:px-10 md:py-6">
      <header className="flex min-h-9 items-center gap-3 text-body">
        <Link href={HOME} aria-label="Home" className="-m-2 rounded-lg p-2 focus-visible:outline-3 focus-visible:outline-ring">
          <ArrowLeft className="size-5" />
        </Link>
        <p className="mr-auto font-semibold">Parent report</p>
        <SampleLabel />
      </header>

      <div className="enter grid flex-1 gap-6 lg:grid-cols-2 lg:gap-8">
        <section className="flex flex-col gap-6 rounded-[20px] border border-line bg-card p-5 md:gap-8 md:p-8">
          <div className="flex flex-col gap-3">
            <h1 className="font-heading text-[2.25rem] leading-[1.05] font-semibold text-balance md:text-display">
              {student.name} studied on {days}&nbsp;days this week.
            </h1>
            <p className="text-body text-muted-foreground md:text-h2">
              {Math.floor(total / 60)} hours {total % 60} minutes in all
            </p>
          </div>

          <figure className="flex min-h-56 flex-1 flex-col gap-3">
            <figcaption className="text-small font-semibold text-muted-foreground md:text-body">Minutes each day</figcaption>
            <ul className="flex flex-1 gap-2 border-b border-line md:gap-4">
              {week.minutes.map(({ day, minutes }, i) => (
                <li key={day} className="relative flex flex-1 flex-col items-center justify-end">
                  <span className="sr-only">{day}: </span>
                  <span className={minutes ? "text-small font-semibold md:text-body" : "text-small text-muted-foreground md:text-body"}>
                    {minutes}
                    <span className="sr-only"> minutes</span>
                  </span>
                  {/* 76%: leaves room for the number above the longest bar. */}
                  <span
                    aria-hidden
                    data-minutes={minutes}
                    className="grow-y w-full max-w-12 shrink-0 rounded-t-lg bg-ink"
                    style={{ height: `${(minutes / longest) * 76}%`, "--i": i } as React.CSSProperties}
                  />
                </li>
              ))}
            </ul>
            <div aria-hidden className="flex gap-2 text-center text-small text-muted-foreground md:gap-4">
              {week.minutes.map(({ day }) => (
                <span key={day} className="flex-1">
                  {day.slice(0, 3)}
                </span>
              ))}
            </div>
          </figure>
        </section>

        <section className="flex flex-col gap-6">
          <dl className="flex flex-col rounded-[20px] border border-line bg-card px-5 md:px-8 lg:flex-1 lg:justify-between">
            {facts.map(({ name, value, dot }) => (
              <div key={name} className="grid gap-x-6 gap-y-0.5 border-b border-line py-3 last:border-b-0 md:grid-cols-[11rem_1fr] md:items-baseline">
                <dt className="flex items-center gap-2 text-small text-muted-foreground md:text-body">
                  {dot && <span aria-hidden className={`size-2.5 shrink-0 rounded-full ${dot}`} />}
                  {name}
                </dt>
                <dd className="text-body leading-snug font-semibold text-pretty md:text-[1.1875rem]">{value}</dd>
              </div>
            ))}
          </dl>

          {/* Something to do with the report, for a parent who has not studied Biology. */}
          <div className="flex flex-col gap-2 rounded-[20px] border border-ink/15 bg-ink-wash p-5 md:p-7">
            <h2 className="text-small font-semibold md:text-body">Ask {student.name} this week</h2>
            <p className="font-hand text-[1.75rem] leading-tight text-balance text-ink md:text-[2rem]">{week.ask.question}</p>
            <p className="text-body text-muted-foreground">The answer: {week.ask.answer}</p>
          </div>
        </section>
      </div>
    </main>
  );
}
