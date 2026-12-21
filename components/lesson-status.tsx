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

/** Where this student stopped, and what they have done: read from this browser. Null on the server. */
export function useSavedLesson(lessonId: string, timings: Timings) {
  // A string, so React can tell when it changes. Empty on the server, which cannot know.
  const stored = useSyncExternalStore(
    subscribe,
    () => `${loadResumePoint(lessonId, timings)}|${storedProgress(lessonId)}`,
    () => "",
  );
  if (!stored) return null;
  const split = stored.indexOf("|");
  return { at: Number(stored.slice(0, split)), progress: readProgress(stored.slice(split + 1)) };
}

type Props = { lessonId: string; title: string; timings: Timings; parts: number; detail: string };

/** Today's lesson on Home: where this student stopped. */
export function LessonStatus({ lessonId, title, timings, parts, detail }: Props) {
  const saved = useSavedLesson(lessonId, timings);
  const at = saved?.at ?? 0;
  const result = saved?.progress.check.result;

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
        <h2 className="mt-1 font-heading text-[1.625rem] leading-tight font-semibold text-balance md:text-h1">{title}</h2>
      </div>
      <Link href="/lesson/cell" className={cn(buttonVariants(), "h-12 rounded-xl bg-ink px-6 text-body font-semibold text-white hover:bg-ink/90 md:h-13")}>
        {action}
      </Link>
    </>
  );
}
