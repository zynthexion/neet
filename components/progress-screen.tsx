"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Stop, type StopState } from "@/components/roadmap-line";
import { Button, buttonVariants } from "@/components/ui/button";
import { clearLesson, isPassed, readProgress, storedProgress, type Progress } from "@/lib/lesson";
import { cn } from "@/lib/utils";

const bigButton = "h-14 rounded-2xl px-6 text-xl font-semibold md:h-18 md:px-10 md:text-3xl";

function slideStatus({ heard, known, skips }: Progress, slide: number) {
  if (known.includes(slide)) return "Knew it already";
  const tried = skips.some((s) => s.slide === slide);
  if (heard.includes(slide)) return tried ? "Tried to skip, then heard" : "Heard";
  return tried ? "Tried to skip, not heard yet" : "Not yet";
}

const listeners = new Set<() => void>();
function subscribe(changed: () => void) {
  listeners.add(changed);
  window.addEventListener("storage", changed); // another tab
  return () => {
    listeners.delete(changed);
    window.removeEventListener("storage", changed);
  };
}

type Props = { lessonId: string; title: string; href: string; slides: string[] };

/** What this student has really done. Everything here comes from this browser. */
export function ProgressScreen({ lessonId, title, href, slides }: Props) {
  const [asking, setAsking] = useState(false);
  // Null on the server, which cannot know.
  const stored = useSyncExternalStore(subscribe, () => storedProgress(lessonId), () => null);
  const progress = readProgress(stored ?? "");
  const { result, wrong } = progress.check;

  const passed = slides.filter((_, i) => isPassed(progress, i)).length;
  const next = slides.findIndex((_, i) => !isPassed(progress, i));
  const started = passed > 0 || progress.skips.length > 0;
  const rows: { name: string; status: string; state: StopState }[] = [
    ...slides.map((name, i) => ({
      name,
      status: slideStatus(progress, i),
      state: isPassed(progress, i) ? ("done" as const) : started && i === next ? ("now" as const) : ("next" as const),
    })),
    {
      name: "Question at the end",
      status: result === "done" ? "Done" : result === "revise" ? "Revise" : wrong ? "Not finished" : "Not yet",
      state: result === "done" ? "done" : result || (started && next === -1) ? "now" : "next",
    },
  ];

  return (
    <main className="mx-auto flex min-h-dvh max-w-[110rem] flex-col gap-6 px-5 py-5 md:gap-8 md:px-14 md:py-8">
      <header className="flex items-center gap-3 text-lg md:text-2xl">
        <Link href="/" aria-label="Home" className="-m-2 rounded-lg p-2 focus-visible:outline-3 focus-visible:outline-ring">
          <ArrowLeft className="size-6 md:size-8" />
        </Link>
        <p className="mr-auto font-semibold">My progress</p>
        <p className="text-base text-muted-foreground md:text-2xl">From this laptop</p>
      </header>

      {stored !== null && (
        <div className="grid flex-1 gap-8 lg:grid-cols-2 lg:gap-16">
          <section className="flex flex-col gap-6 lg:justify-between">
            <div className="flex flex-col gap-3">
              <h1 className="font-heading text-[clamp(2.25rem,min(4.6vw,8.5vh),5.25rem)] leading-[1.02] font-bold text-balance">
                {started ? (
                  <>
                    You have finished {passed}&nbsp;of&nbsp;{slides.length}&nbsp;parts.
                  </>
                ) : (
                  "Nothing here yet."
                )}
              </h1>
              <p className="text-xl text-pretty text-muted-foreground md:text-3xl">
                {!started
                  ? "Open the lesson, and each part you finish is ticked here."
                  : result === "revise"
                    ? `${title} is marked “Revise”. Come back to it any time.`
                    : title}
              </p>
            </div>
            {asking ? (
              <div role="alertdialog" aria-labelledby="start-over" className="flex flex-col gap-4">
                <p id="start-over" className="text-xl font-semibold text-pretty md:text-3xl">
                  Clear your progress in this lesson? This cannot be undone.
                </p>
                <div className="flex flex-wrap gap-3 md:gap-5">
                  <Button autoFocus onClick={() => setAsking(false)} className={bigButton}>
                    Keep it
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => {
                      clearLesson(lessonId);
                      setAsking(false);
                      listeners.forEach((changed) => changed());
                    }}
                    className={bigButton}
                  >
                    Clear it
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap gap-3 md:gap-5">
                <Link href={href} className={cn(buttonVariants(), bigButton)}>
                  {started ? "Go to the lesson" : "Open the lesson"}
                </Link>
                {started && (
                  <Button variant="secondary" onClick={() => setAsking(true)} className={bigButton}>
                    Start over
                  </Button>
                )}
              </div>
            )}
          </section>

          <ol aria-label={title} className="flex flex-col gap-3 max-lg:order-none lg:justify-between lg:gap-0">
            {rows.map(({ name, status, state }) => (
              <li key={name} className="flex items-center gap-3 md:gap-5">
                <Stop state={state} className="size-9 md:size-[clamp(2.25rem,5.2vh,3.5rem)]" />
                <div>
                  <p className="text-lg leading-tight font-semibold text-pretty md:text-[clamp(1.25rem,min(1.7vw,3vh),2rem)]">{name}</p>
                  <p className="text-base text-muted-foreground md:text-[clamp(1.0625rem,min(1.3vw,2.4vh),1.5rem)]">{status}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}
    </main>
  );
}
