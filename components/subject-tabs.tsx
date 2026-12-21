"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { Tabs } from "@base-ui/react/tabs";
import { ChevronDown } from "lucide-react";
import { Stop } from "@/components/roadmap-line";
import { buttonVariants } from "@/components/ui/button";
import { formatTime, isPassed, readProgress, storedProgress } from "@/lib/lesson";
import { cn } from "@/lib/utils";

const pen = { fill: "none", stroke: "var(--ink)", strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 3.5 } as const;

/** Drawn with the same pen as the slides, in place of pictures. */
function Kind({ kind }: { kind: "lesson" | "test" }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden className="size-10 shrink-0 md:size-12">
      <path d="M8 10C20 8 30 9 41 10S42 30 40 39 18 40 8 39 6 20 8 10" {...pen} />
      {kind === "lesson" ? (
        <path d="M20 17C24 20 28 22 31 24 27 27 23 29 19 31 19 26 20 21 20 17" {...pen} />
      ) : (
        <path d="M15 25C18 27 20 29 21 31 24 25 28 20 34 15" {...pen} />
      )}
    </svg>
  );
}

const subscribe = (changed: () => void) => {
  window.addEventListener("storage", changed);
  return () => window.removeEventListener("storage", changed);
};

const row = "flex items-center gap-4 border-b-2 border-foreground/10 py-4 md:gap-6 md:py-5";
const name = "text-xl leading-tight font-semibold text-pretty md:text-[clamp(1.375rem,1.7vw,2rem)]";
const detail = "text-lg text-muted-foreground md:text-2xl";

type Props = {
  subjects: { name: string; chapters: string[] }[];
  lesson: { id: string; title: string; href: string; parts: { title: string; seconds: number }[] };
};

export function SubjectTabs({ subjects, lesson }: Props) {
  const stored = useSyncExternalStore(subscribe, () => storedProgress(lesson.id), () => "");
  const progress = readProgress(stored);
  const total = lesson.parts.reduce((sum, p) => sum + p.seconds, 0);

  return (
    <Tabs.Root defaultValue={subjects[0].name} className="flex flex-col gap-6 md:gap-8">
      <Tabs.List className="flex gap-2 self-start rounded-2xl bg-secondary p-1.5 md:gap-3 md:p-2">
        {subjects.map((s) => (
          <Tabs.Tab
            key={s.name}
            value={s.name}
            className="h-12 rounded-xl px-4 text-lg font-semibold text-muted-foreground focus-visible:outline-3 focus-visible:outline-ring data-active:bg-card data-active:text-foreground data-active:shadow-sm md:h-16 md:px-8 md:text-3xl"
          >
            {s.name}
          </Tabs.Tab>
        ))}
      </Tabs.List>

      {subjects.map((s) => {
        const ready = s.chapters.filter((c) => c === lesson.title).length;
        return (
          <Tabs.Panel key={s.name} value={s.name} className="flex flex-col focus-visible:outline-none">
            <p className={cn(detail, "pb-2")}>
              {s.chapters.length} chapters, {ready} ready in this demo
            </p>
            <ul className="border-t-2 border-foreground/10">
              {s.chapters.map((chapter) =>
                chapter === lesson.title ? (
                  <li key={chapter}>
                    <details open className="group border-b-2 border-foreground/10">
                      <summary className="flex cursor-pointer list-none items-center gap-4 py-4 focus-visible:outline-3 focus-visible:outline-ring md:gap-6 md:py-5 [&::-webkit-details-marker]:hidden">
                        <div className="flex-1">
                          <p className={name}>{chapter}</p>
                          <p className={detail}>
                            {lesson.parts.length} parts, {formatTime(total)}
                          </p>
                        </div>
                        <ChevronDown aria-hidden className="size-7 shrink-0 transition-transform group-open:rotate-180 md:size-9" />
                      </summary>
                      <ol aria-label={`Parts of ${chapter}`} className="flex flex-col gap-3 pb-5 md:gap-4 md:pl-2">
                        {lesson.parts.map((part, i) => (
                          <li key={part.title} className="flex items-center gap-4 md:gap-5" data-seconds={part.seconds}>
                            <Stop state={isPassed(progress, i) ? "done" : "next"} className="size-9 md:size-11" />
                            <span className="flex-1 text-lg leading-tight text-pretty md:text-2xl">{part.title}</span>
                            <span className={cn(detail, "shrink-0 tabular-nums")}>{formatTime(part.seconds)}</span>
                          </li>
                        ))}
                      </ol>
                      <Link
                        href={lesson.href}
                        className={cn(buttonVariants(), "mb-5 h-14 rounded-2xl px-6 text-xl font-semibold md:h-16 md:px-8 md:text-2xl")}
                      >
                        Open the lesson
                      </Link>
                    </details>
                  </li>
                ) : (
                  <li key={chapter} className={row}>
                    <Kind kind="lesson" />
                    <div>
                      <p className={cn(name, "font-normal")}>{chapter}</p>
                      <p className={detail}>Not in this demo</p>
                    </div>
                  </li>
                ),
              )}
              {s.chapters.includes(lesson.title) && (
                <li className={row}>
                  <Kind kind="test" />
                  <div>
                    <p className={cn(name, "font-normal")}>Chapter test, 10 questions</p>
                    <p className={detail}>Not in this demo</p>
                  </div>
                </li>
              )}
            </ul>
          </Tabs.Panel>
        );
      })}
    </Tabs.Root>
  );
}
