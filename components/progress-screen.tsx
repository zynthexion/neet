"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { AppMenu } from "@/components/app-menu";
import { ArrowLeft } from "lucide-react";
import { Stop, type StopState } from "@/components/roadmap-line";
import { Button, buttonVariants } from "@/components/ui/button";
import { clearLesson, isPassed, readProgress, storedProgress, type Progress } from "@/lib/lesson";
import { cn } from "@/lib/utils";
import { HOME } from "@/lib/routes";

const bigButton = "h-12 rounded-xl px-6 text-body font-semibold md:h-13";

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
    <main className="mx-auto flex min-h-dvh w-full max-w-6xl flex-col gap-6 px-5 py-4 md:gap-10 md:px-10 md:py-6">
      <header className="flex min-h-9 items-center gap-3 text-body">
        <Link href={HOME} aria-label="Home" className="-m-2 rounded-lg p-2 focus-visible:outline-3 focus-visible:outline-ring">
          <ArrowLeft className="size-5" />
        </Link>
        <p className="mr-auto font-semibold">My progress</p>
        <p className="text-small text-muted-foreground md:text-body">From this laptop</p>
        <AppMenu />
      </header>

      {stored !== null && (
        <div className="enter grid flex-1 gap-6 lg:grid-cols-2 lg:gap-8">
          <section className="flex flex-col gap-6 lg:justify-between lg:py-4">
            <div className="flex flex-col gap-3">
              <h1 className="font-heading text-[2.25rem] leading-[1.05] font-semibold text-balance md:text-display">
                {started ? (
                  <>
                    You have finished {passed}&nbsp;of&nbsp;{slides.length}&nbsp;parts.
                  </>
                ) : (
                  "Nothing here yet."
                )}
              </h1>
              <p className="text-body text-pretty text-muted-foreground md:text-h2">
                {!started
                  ? "Open the lesson, and each part you finish is ticked here."
                  : result === "revise"
                    ? `${title} is marked “Revise”. Come back to it any time.`
                    : title}
              </p>
            </div>
            {asking ? (
              <div role="alertdialog" aria-labelledby="start-over" className="flex flex-col gap-4">
                <p id="start-over" className="text-body font-semibold text-pretty md:text-h2">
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
                <Link href={href} className={cn(buttonVariants(), bigButton, "lift bg-ink text-white hover:bg-ink/90")}>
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

          <ol aria-label={title} className="flex flex-col gap-1 rounded-[20px] border border-line bg-card p-4 max-lg:order-none md:p-6 lg:justify-between">
            {rows.map(({ name, status, state }, i) => (
              <li key={name} className="flex items-center gap-3 py-1.5 md:gap-4">
                <Stop
                  state={state}
                  color="var(--bio)"
                  className={cn("size-8 md:size-10", state === "done" && "pop")}
                  style={{ "--i": i } as React.CSSProperties}
                />
                <div>
                  <p className="text-body leading-tight font-semibold text-pretty md:text-[1.1875rem]">{name}</p>
                  <p className="text-small text-muted-foreground">{status}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}
    </main>
  );
}
