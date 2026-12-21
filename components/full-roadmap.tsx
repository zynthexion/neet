"use client";

import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { useSavedLesson } from "@/components/lesson-status";
import { chapterStatus, STATUS_WORD, StatusMark, type Status } from "@/components/status-mark";
import { buttonVariants } from "@/components/ui/button";
import { isPassed, positionAt, type Timings } from "@/lib/lesson";
import { cn } from "@/lib/utils";

type Topic = { title: string; status: string };
type Chapter = { title: string; topics?: Topic[]; live?: string };
type Props = {
  subjects: { name: string; chapters: Chapter[] }[];
  lesson: { id: string; title: string; href: string; timings: Timings; parts: string[] };
};

// Bigger from 1536 px up, so it reads across a room on the projector.
const detail = "text-base text-muted-foreground md:text-xl 2xl:text-2xl";

/** Every chapter in the plan, and how far this student has got. Only the Cell chapter is real. */
export function FullRoadmap({ subjects, lesson }: Props) {
  const saved = useSavedLesson(lesson.id, lesson.timings);

  // The Cell lesson's parts, from this browser.
  const here = saved && saved.at > 0 ? positionAt(lesson.timings, saved.at).slide : -1;
  const liveTopics = lesson.parts.map((title, i) => ({
    title,
    status: (saved && isPassed(saved.progress, i) ? "done" : i === here ? "doing" : "todo") as Status,
  }));
  const result = saved?.progress.check.result;
  const liveStatus: Status =
    result === "revise" ? "revise" : result === "done" ? "done" : liveTopics.some((t) => t.status !== "todo") ? "doing" : "todo";

  const rows = subjects.map((s) => ({
    name: s.name,
    chapters: s.chapters.map((c) => {
      const topics = c.live ? liveTopics : (c.topics ?? []).map((t) => ({ ...t, status: t.status as Status }));
      return { title: c.title, live: !!c.live, topics, status: c.live ? liveStatus : chapterStatus(topics.map((t) => t.status)) };
    }),
  }));
  const all = rows.flatMap((s) => s.chapters);
  const count = (status: Status) => all.filter((c) => c.status === status).length;

  return (
    <div className="flex flex-col gap-6 md:gap-10">
      <div className="flex flex-col gap-1">
        <p className="text-xl font-semibold text-pretty md:text-3xl 2xl:text-4xl" data-testid="roadmap-summary">
          {all.length} chapters: {count("done")} done, {count("doing")} in progress, {count("revise")} to revise,{" "}
          {count("todo")} not started
        </p>
        <p className={detail}>The Cell chapter shows what was done on this laptop.</p>
      </div>
      <div className="grid items-start gap-8 lg:grid-cols-3 lg:gap-12 2xl:gap-16">
        {rows.map(({ name, chapters }) => (
          <section key={name} aria-label={name} className="flex flex-col">
            <h2 className="pb-2 font-heading text-3xl leading-none font-bold md:text-5xl 2xl:pb-3 2xl:text-6xl">{name}</h2>
            <ul className="border-t-2 border-foreground/10">
              {chapters.map((c) => {
                const done = c.topics.filter((t) => t.status === "done").length;
                return (
                  <li key={c.title} data-chapter={c.title} data-status={c.status}>
                    <details open={c.live} className="group border-b-2 border-foreground/10">
                      <summary className="flex cursor-pointer list-none items-center gap-3 py-3 focus-visible:outline-3 focus-visible:outline-ring md:gap-4 md:py-4 2xl:gap-5 2xl:py-5 [&::-webkit-details-marker]:hidden">
                        <StatusMark status={c.status} className="size-9 md:size-11 2xl:size-14" />
                        <div className="flex-1">
                          <p className="text-lg leading-tight font-semibold text-pretty md:text-2xl 2xl:text-[2rem]">{c.title}</p>
                          <p className={detail}>
                            {STATUS_WORD[c.status]}, {done} of {c.topics.length} topics done
                          </p>
                        </div>
                        <ChevronDown aria-hidden className="size-6 shrink-0 transition-transform group-open:rotate-180 md:size-8 2xl:size-10" />
                      </summary>
                      <ol aria-label={`Topics in ${c.title}`} className="flex flex-col gap-2 pb-4 pl-1 md:gap-3 2xl:gap-4 2xl:pb-6">
                        {c.topics.map((t) => (
                          <li key={t.title} data-status={t.status} className="flex items-center gap-3">
                            <StatusMark status={t.status} className="size-7 md:size-8 2xl:size-10" />
                            <span className="flex-1 text-base leading-tight text-pretty md:text-xl 2xl:text-[1.625rem]">{t.title}</span>
                            <span className={cn(detail, "shrink-0")}>{STATUS_WORD[t.status]}</span>
                          </li>
                        ))}
                      </ol>
                      {c.live && (
                        <Link
                          href={lesson.href}
                          className={cn(buttonVariants(), "mb-4 h-12 rounded-xl px-5 text-lg font-semibold md:h-14 md:text-2xl 2xl:mb-6 2xl:h-16 2xl:px-7 2xl:text-3xl")}
                        >
                          Open the lesson
                        </Link>
                      )}
                    </details>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
