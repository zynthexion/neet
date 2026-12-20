import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { SampleLabel } from "@/components/sample-label";
import sample from "@/content/sample.json";

const { student, week } = sample;

// Added up here, so the totals always match the bars.
const total = week.minutes.reduce((sum, d) => sum + d.minutes, 0);
const days = week.minutes.filter((d) => d.minutes).length;
const longest = Math.max(...week.minutes.map((d) => d.minutes));
const doubts = week.doubts.answered + week.doubts.teacher;

const facts = [
  { name: "Lessons finished", value: `${week.lessons.finished} of ${week.lessons.planned}` },
  { name: "Practice", value: `${week.practice.correct} of ${week.practice.questions} correct` },
  {
    name: "Doubts asked",
    value: `${doubts} in all: ${week.doubts.answered} answered at once, ${week.doubts.teacher} sent to a subject teacher`,
  },
  { name: "Going well", value: week.goingWell },
  { name: "Needs more time", value: week.needsTime },
  { name: "Next week", value: week.next },
];

/** For a parent, who may not know any science, so it reads as sentences first. */
export default function ReportPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[110rem] flex-col gap-6 px-5 py-5 md:gap-8 md:px-14 md:py-8">
      <header className="flex items-center gap-3 text-lg md:text-2xl">
        <Link href="/" aria-label="Home" className="-m-2 rounded-lg p-2 focus-visible:outline-3 focus-visible:outline-ring">
          <ArrowLeft className="size-6 md:size-8" />
        </Link>
        <p className="mr-auto font-semibold">Parent report</p>
        <SampleLabel />
      </header>

      <div className="grid flex-1 gap-8 lg:grid-cols-2 lg:gap-16">
        <section className="flex flex-col gap-6 md:gap-[4vh]">
          <div className="flex flex-col gap-3">
            <h1 className="font-heading text-[clamp(2.25rem,min(4.6vw,8.5vh),5.25rem)] leading-[1.02] font-bold text-balance">
              {student.name} studied on {days}&nbsp;days this week.
            </h1>
            <p className="text-xl text-muted-foreground md:text-3xl">
              {Math.floor(total / 60)} hours {total % 60} minutes in all
            </p>
          </div>

          <figure className="flex min-h-56 flex-1 flex-col gap-3">
            <figcaption className="text-lg font-semibold md:text-2xl">Minutes each day</figcaption>
            <ul className="flex flex-1 gap-2 border-b-2 border-foreground/25 md:gap-5">
              {week.minutes.map(({ day, minutes }) => (
                <li key={day} className="relative flex flex-1 flex-col items-center justify-end">
                  <span className="sr-only">{day}: </span>
                  <span className={minutes ? "text-lg font-semibold md:text-2xl" : "text-lg text-muted-foreground md:text-2xl"}>
                    {minutes}
                    <span className="sr-only"> minutes</span>
                  </span>
                  {/* 76%: leaves room for the number above the longest bar. */}
                  <span
                    aria-hidden
                    data-minutes={minutes}
                    className="w-full max-w-14 shrink-0 rounded-t-md bg-ink"
                    style={{ height: `${(minutes / longest) * 76}%` }}
                  />
                </li>
              ))}
            </ul>
            <div aria-hidden className="flex gap-2 text-center text-base text-muted-foreground md:gap-5 md:text-xl">
              {week.minutes.map(({ day }) => (
                <span key={day} className="flex-1">
                  {day.slice(0, 3)}
                </span>
              ))}
            </div>
          </figure>
        </section>

        <section className="flex flex-col gap-6 md:gap-[3.5vh]">
          <dl className="flex flex-col gap-4 md:gap-[2.4vh] lg:flex-1 lg:justify-between">
            {facts.map(({ name, value }) => (
              <div key={name} className="grid gap-x-6 md:grid-cols-[13rem_1fr] md:items-baseline">
                <dt className="text-base text-muted-foreground md:text-xl">{name}</dt>
                <dd className="text-xl leading-snug font-semibold text-pretty md:text-[clamp(1.375rem,1.5vw,1.75rem)]">{value}</dd>
              </div>
            ))}
          </dl>

          {/* Something to do with the report, for a parent who has not studied Biology. */}
          <div className="flex flex-col gap-2 rounded-3xl bg-card p-5 md:p-8">
            <h2 className="text-lg font-semibold md:text-2xl">Ask {student.name} this week</h2>
            <p className="font-hand text-[clamp(1.75rem,2.6vw,3rem)] leading-tight text-balance text-ink">{week.ask.question}</p>
            <p className="text-lg text-muted-foreground md:text-2xl">The answer: {week.ask.answer}</p>
          </div>
        </section>
      </div>
    </main>
  );
}
