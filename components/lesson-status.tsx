"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { formatTime, loadResumePoint, positionAt, readProgress, storedProgress, type Timings } from "@/lib/lesson";
import { cn } from "@/lib/utils";

const subscribe = (changed: () => void) => {
  window.addEventListener("storage", changed); // another tab
  return () => window.removeEventListener("storage", changed);
};

type Props = { lessonId: string; title: string; timings: Timings; parts: number; detail: string };

/** Today's lesson on Home: where this student stopped, read from this browser. */
export function LessonStatus({ lessonId, title, timings, parts, detail }: Props) {
  // A string, so React can tell when it changes. Empty on the server, which cannot know.
  const stored = useSyncExternalStore(
    subscribe,
    () => `${loadResumePoint(lessonId, timings)}|${storedProgress(lessonId)}`,
    () => "",
  );
  const [at, progress] = stored ? [Number(stored.split("|")[0]), readProgress(stored.slice(stored.indexOf("|") + 1))] : [0, null];
  const result = progress?.check.result;

  let status = `Lesson, ${Math.round(timings.duration / 60)} min`;
  let action = "Open the Cell lesson";
  if (result) status = result === "done" ? "Finished" : "Finished, marked Revise";
  else if (at > 0) {
    status = `Paused at ${formatTime(at)}, part ${positionAt(timings, at).slide + 1} of ${parts}`;
    action = "Continue the lesson";
  }

  return (
    <>
      <div>
        <p className={detail} data-testid="lesson-status">
          {status}
        </p>
        <h2 className="font-heading text-[clamp(1.75rem,3vw,3.5rem)] leading-[1.05] font-bold text-balance">{title}</h2>
      </div>
      <Link href="/lesson/cell" className={cn(buttonVariants(), "h-14 rounded-2xl px-6 text-xl md:h-18 md:px-10 md:text-3xl")}>
        {action}
      </Link>
    </>
  );
}
