"use client";

import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { useSavedLesson } from "@/components/lesson-status";
import { chapterStatus, STATUS_WORD, StatusMark, type Status } from "@/components/status-mark";
import { buttonVariants } from "@/components/ui/button";
import { isPassed, positionAt, type Timings } from "@/lib/lesson";
import { TONE, tone } from "@/lib/subject-tone";
import { cn } from "@/lib/utils";

type Topic = { title: string; status: string };
type Chapter = { title: string; topics?: Topic[]; live?: string; course?: string };
type Props = {
  subjects: { name: string; chapters: Chapter[] }[];
  lesson: { id: string; title: string; href: string; timings: Timings; parts: string[] };
};

const detail = "text-small text-muted-foreground";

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
      return { title: c.title, live: !!c.live, course: c.course, topics, status: c.live ? liveStatus : chapterStatus(topics.map((t) => t.status)) };
    }),
  }));
  const all = rows.flatMap((s) => s.chapters);
  const count = (status: Status) => all.filter((c) => c.status === status).length;

  return (
    <div className="flex flex-col gap-6 md:gap-8">
      <div className="flex flex-col gap-1">
        <p className="text-body font-semibold text-pretty md:text-h2" data-testid="roadmap-summary">
          {all.length} chapters: {count("done")} done, {count("doing")} in progress, {count("revise")} to revise,{" "}
          {count("todo")} not started
        </p>
        <p className={detail}>The Cell chapter shows what was done on this laptop.</p>
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-3 lg:gap-6">
        {rows.map(({ name, chapters }) => {
          const t = TONE[tone(name)];
          const finished = chapters.filter((c) => c.status === "done").length;
          return (
          <section key={name} aria-label={name} className="flex flex-col overflow-hidden rounded-[20px] border border-line bg-card">
            <div className={cn("flex flex-col gap-2.5 px-5 pt-4 pb-4", t.wash)}>
              <div className="flex items-baseline justify-between gap-3">
                <h2 className={cn("font-heading text-h2 leading-none font-semibold", t.text)}>{name}</h2>
                <p className={cn("text-small font-semibold", t.text)}>
                  {finished} of {chapters.length} done
                </p>
              </div>
              <div aria-hidden className="h-2 overflow-hidden rounded-full bg-card">
                <div className={cn("fill-x h-full rounded-full", t.fill)} style={{ width: `${(finished / chapters.length) * 100}%` }} />
              </div>
            </div>
            <ul className="px-5 pb-2">
              {chapters.map((c) => {
                const done = c.topics.filter((t) => t.status === "done").length;
                return (
                  <li key={c.title} data-chapter={c.title} data-status={c.status}>
                    <details open={c.live} className="group border-t border-line">
                      <summary className="flex cursor-pointer list-none items-center gap-3 py-3 focus-visible:outline-3 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
                        <StatusMark status={c.status} className="size-8" color={t.color} />
                        <div className="flex-1">
                          <p className="text-body leading-tight font-semibold text-pretty">{c.title}</p>
                          <p className={detail}>
                            {STATUS_WORD[c.status]}, {done} of {c.topics.length} topics done
                          </p>
                        </div>
                        <ChevronDown aria-hidden className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
                      </summary>
                      <ol aria-label={`Topics in ${c.title}`} className="flex flex-col gap-2 pb-4 pl-1">
                        {c.topics.map((topic) => (
                          <li key={topic.title} data-status={topic.status} className="flex items-center gap-3">
                            <StatusMark status={topic.status} className="size-6" color={t.color} />
                            <span className="flex-1 text-small leading-tight text-pretty md:text-body">{topic.title}</span>
                            <span className={cn(detail, "shrink-0")}>{STATUS_WORD[topic.status]}</span>
                          </li>
                        ))}
                      </ol>
                      {c.course && (
                        <p className={cn(detail, "-mt-2 pb-3 pl-1")} data-testid="course-note">
                          {c.course}
                        </p>
                      )}
                      {c.live && (
                        <Link
                          href={lesson.href}
                          className={cn(buttonVariants(), "lift mb-4 h-10 rounded-xl px-4 text-small font-semibold text-white md:text-body", t.button, "hover:opacity-90")}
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
          );
        })}
      </div>
    </div>
  );
}
