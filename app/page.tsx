import Link from "next/link";
import { Mic } from "lucide-react";
import { LessonStatus } from "@/components/lesson-status";
import { Path, Stop } from "@/components/roadmap-line";
import { SampleLabel } from "@/components/sample-label";
import { textLink } from "@/components/sample-screen";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import lesson from "@/content/cell-lesson.json";
import sample from "@/content/sample.json";
import timings from "@/content/cell-timings.json";

const { student, today } = sample;
const detail = "text-lg text-muted-foreground md:text-2xl";
const footerLink = cn(
  buttonVariants({ variant: "secondary" }),
  "h-14 flex-auto rounded-2xl px-2 text-lg min-[380px]:text-xl md:h-18 md:flex-none md:px-8 md:text-3xl",
);
const stop = "relative grid grid-cols-[3rem_1fr] gap-x-4 pb-7 last:pb-0 lg:grid-cols-1 lg:grid-rows-[3rem_auto] lg:gap-y-5 lg:pb-0";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[110rem] flex-col gap-6 px-5 py-5 md:gap-10 md:px-14 md:py-10">
      <header className="flex items-center justify-between gap-4">
        <p className="font-heading text-2xl leading-none font-bold md:text-4xl">LearnWithAI</p>
        <Link
          href="/report"
          className={cn(buttonVariants({ variant: "secondary" }), "h-11 rounded-xl px-4 text-lg md:h-14 md:px-6 md:text-2xl")}
        >
          Parent report
        </Link>
      </header>

      <div className="flex flex-1 flex-col justify-center gap-6 md:gap-[6vh]">
        <div className="flex flex-col gap-2 md:gap-3">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <h1 className="font-heading text-[clamp(2.25rem,min(5vw,9vh),5.5rem)] leading-none font-bold">
              Today&rsquo;s roadmap
            </h1>
            <SampleLabel />
          </div>
          <p className={detail}>
            {student.name}, {student.class}, {student.exam}.{" "}
            <Link href="/diagnostic/result" className={textLink}>
              Why this plan?
            </Link>
          </p>
        </div>

        {/* Only the lesson opens in this demo, so only the lesson has a button. */}
        <ol className="flex flex-col lg:grid lg:grid-cols-[1fr_1.7fr_1fr]">
          <li className={stop}>
            <Stop state="done" />
            <Path travelled />
            <div className="lg:pr-8">
              <p className={detail}>
                {today.before.kind}, {today.before.minutes} min. Done
              </p>
              <p className="text-xl leading-tight font-semibold text-balance md:text-3xl">{today.before.title}</p>
            </div>
          </li>
          <li className={stop} aria-current="step">
            <Stop state="now" />
            <Path travelled={false} />
            <div className="flex flex-col items-start gap-4 rounded-3xl bg-card p-5 md:gap-6 md:p-8 lg:mr-10">
              <LessonStatus
                lessonId={lesson.id}
                title={lesson.title}
                timings={timings}
                parts={lesson.slides.length}
                detail={detail}
              />
            </div>
          </li>
          <li className={stop}>
            <Stop state="next" />
            <div>
              <p className={detail}>
                {today.after.kind}, {today.after.minutes} min
              </p>
              <p className="text-xl leading-tight font-semibold text-balance md:text-3xl">{today.after.title}</p>
              <p className={cn(detail, "mt-3 md:mt-5")}>Tomorrow: {today.tomorrow}</p>
            </div>
          </li>
        </ol>
      </div>

      <footer className="flex flex-col gap-4 md:flex-row md:items-center md:gap-5">
        {/* Opens the doubt screen, where typing and speaking happen. */}
        <Link
          href="/doubt"
          className="flex min-h-16 items-center gap-4 rounded-2xl border-2 border-foreground/20 bg-card px-5 py-3 text-lg text-muted-foreground transition-colors hover:border-foreground/40 focus-visible:outline-3 focus-visible:outline-ring md:min-h-18 md:gap-6 md:px-8 md:text-3xl md:flex-1"
        >
          <Mic aria-hidden className="size-7 shrink-0 text-foreground md:size-10" />
          <span>
            <span className="font-semibold text-foreground">Ask a doubt.</span> Type it or say it.
          </span>
        </Link>
        <nav aria-label="More" className="flex gap-2 md:gap-5">
          <Link href="/progress" className={footerLink}>
            My progress
          </Link>
          <Link href="/menu" className={footerLink}>
            Menu
          </Link>
        </nav>
      </footer>
    </main>
  );
}
