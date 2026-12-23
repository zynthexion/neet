import { readFileSync } from "node:fs";
import path from "node:path";
import Link from "next/link";
import { Mic } from "lucide-react";
import { FullRoadmap } from "@/components/full-roadmap";
import { HomeTabs } from "@/components/home-tabs";
import { LessonStatus } from "@/components/lesson-status";
import { Path, Stop } from "@/components/roadmap-line";
import { SampleLabel } from "@/components/sample-label";
import { textLink } from "@/components/sample-screen";
import { TextSize } from "@/components/text-size";
import lesson from "@/content/cell-lesson.json";
import sample from "@/content/sample.json";
import timings from "@/content/cell-timings.json";

const { student, today } = sample;

// Our own animal cell drawing, cropped to the cell, without its labels (hidden in CSS).
const cell = readFileSync(path.join(process.cwd(), "public/diagrams/animal-cell.svg"), "utf8")
  .replace(/<!--[\s\S]*?-->\n?/g, "")
  .replace(/<title[\s\S]*?<\/desc>\n?/, "")
  .replace('viewBox="0 0 960 560" role="img"', 'viewBox="222 50 520 442" aria-hidden="true" focusable="false"')
  .replace(/ aria-labelledby="[^"]*"/, "")
  .replace('id="animal-cell"', 'id="home-cell"');
// Today is a Biology day: the path is drawn in the Biology colour.
const bio = "var(--bio)";
const detail = "text-small text-muted-foreground md:text-body";
const navLink =
  "rounded-lg px-2.5 py-1.5 text-small font-semibold text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-3 focus-visible:outline-ring md:text-body";
const stop = "relative grid grid-cols-[3rem_1fr] gap-x-4 pb-7 last:pb-0 lg:grid-cols-1 lg:grid-rows-[3rem_auto] lg:gap-y-5 lg:pb-0";
const stopTitle = "text-body leading-snug font-semibold text-balance md:text-h2";

export default async function HomePage({ searchParams }: PageProps<"/home">) {
  const { view } = await searchParams;
  return (
    <main className="enter mx-auto flex min-h-dvh w-full max-w-6xl flex-col gap-6 px-5 py-4 md:gap-10 md:px-10 md:py-6">
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className="flex items-center gap-2 font-heading text-h2 leading-none font-bold">
          <span aria-hidden className="flex gap-1">
            <span className="size-2.5 rounded-full bg-bio" />
            <span className="size-2.5 rounded-full bg-phy" />
            <span className="size-2.5 rounded-full bg-chem" />
          </span>
          LearnWithAI
        </p>
        <nav aria-label="More" className="-mx-2.5 flex flex-wrap items-center gap-1 md:gap-2">
          <Link href="/report" className={navLink}>
            Parent report
          </Link>
          <Link href="/progress" className={navLink}>
            My progress
          </Link>
          <Link href="/menu" className={navLink}>
            Menu
          </Link>
          <TextSize className="ml-2 max-md:hidden" />
        </nav>
      </header>

      <h1 className="sr-only">{student.name}&rsquo;s plan</h1>
      <HomeTabs
        initial={view === "roadmap" ? "roadmap" : "today"}
        label={<SampleLabel />}
        intro={
          <p className={detail}>
            {student.name}, {student.class}, {student.exam}.{" "}
            <Link href="/diagnostic/result" className={textLink}>
              Why this plan?
            </Link>
          </p>
        }
        today={
          <div className="flex flex-col gap-8 md:gap-12">
            {/* Only the lesson opens in this demo, so only the lesson has a button. */}
            <ol className="flex flex-col lg:grid lg:grid-cols-[1fr_1.6fr_1fr]">
              <li className={stop}>
                <Stop state="done" color={bio} />
                <Path travelled color={bio} />
                <div className="lg:pr-8">
                  <p className={detail}>
                    {today.before.kind}, {today.before.minutes} min. Done
                  </p>
                  <p className={stopTitle}>{today.before.title}</p>
                </div>
              </li>
              <li className={stop} aria-current="step">
                <Stop state="now" color={bio} />
                <Path travelled={false} color={bio} />
                <div className="lift flex flex-col items-start gap-5 overflow-hidden rounded-[20px] border border-line bg-card p-5 shadow-lift md:p-7 lg:mr-8">
                  <div className="home-cell relative -mx-5 -mt-5 flex h-32 w-[calc(100%+2.5rem)] items-center justify-center bg-bio-wash py-3 md:-mx-7 md:-mt-7 md:h-36 md:w-[calc(100%+3.5rem)]">
                    <div className="h-full" dangerouslySetInnerHTML={{ __html: cell }} />
                    <p className="absolute top-3 left-3 rounded-full bg-card/90 px-3 py-0.5 text-small font-semibold text-bio-deep md:top-4 md:left-4">
                      Biology
                    </p>
                  </div>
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
                <Stop state="next" color={bio} />
                <div>
                  <p className={detail}>
                    {today.after.kind}, {today.after.minutes} min
                  </p>
                  <p className={stopTitle}>{today.after.title}</p>
                  <p className={`${detail} mt-3`}>Tomorrow: {today.tomorrow}</p>
                </div>
              </li>
            </ol>

            {/* Opens the doubt screen, where typing and speaking happen. */}
            <Link
              href="/doubt"
              className="lift group flex h-14 items-center gap-3 rounded-xl border border-line bg-card px-2 text-body text-muted-foreground hover:border-ink/40 focus-visible:outline-3 focus-visible:outline-ring md:h-16 md:gap-4 md:px-2.5"
            >
              <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-lg bg-ink-wash text-ink md:size-11">
                <Mic className="size-5 md:size-6" />
              </span>
              <span className="flex-1">
                <span className="font-semibold text-foreground">Ask a doubt.</span> Type it or say it.
              </span>
            </Link>
          </div>
        }
        roadmap={
          <FullRoadmap
            subjects={sample.subjects}
            lesson={{ id: lesson.id, title: lesson.title, href: "/lesson/cell", timings, parts: lesson.slides.map((s) => s.title) }}
          />
        }
      />
    </main>
  );
}
