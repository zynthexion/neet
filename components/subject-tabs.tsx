"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { Tabs } from "@base-ui/react/tabs";
import { ChevronDown } from "lucide-react";
import { Stop } from "@/components/roadmap-line";
import { buttonVariants } from "@/components/ui/button";
import { formatTime, isPassed, readProgress, storedProgress } from "@/lib/lesson";
import { TONE, tone } from "@/lib/subject-tone";
import { cn } from "@/lib/utils";


/** Drawn with the same pen as the slides, in place of pictures. */
function Kind({ kind, color }: { kind: "lesson" | "test"; color: string }) {
  const pen = { fill: "none", stroke: color, strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 3.5 } as const;
  return (
    <svg viewBox="0 0 48 48" aria-hidden className="size-8 shrink-0 md:size-9">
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

const row = "flex items-center gap-4 border-t border-line py-3.5";
const name = "text-body leading-tight font-semibold text-pretty md:text-[1.1875rem]";
const detail = "text-small text-muted-foreground md:text-body";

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
      <Tabs.List className="flex gap-1 self-start rounded-xl border border-line bg-secondary p-1">
        {subjects.map((s) => (
          <Tabs.Tab
            key={s.name}
            value={s.name}
            className={cn(
              "flex h-10 items-center gap-1.5 rounded-lg px-3 text-body sm:gap-2 sm:px-4 font-semibold text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-3 focus-visible:outline-ring data-active:shadow-sm md:h-11 md:px-6",
              { bio: "data-active:bg-bio-wash data-active:text-bio-deep", phy: "data-active:bg-phy-wash data-active:text-phy-deep", chem: "data-active:bg-chem-wash data-active:text-chem-deep", ink: "data-active:bg-card" }[tone(s.name)],
            )}
          >
            <span aria-hidden className={cn("size-2.5 rounded-full", TONE[tone(s.name)].fill)} />
            {s.name}
          </Tabs.Tab>
        ))}
      </Tabs.List>

      {subjects.map((s) => {
        const ready = s.chapters.filter((c) => c === lesson.title).length;
        const t = TONE[tone(s.name)];
        return (
          <Tabs.Panel key={s.name} value={s.name} className="enter data-ending-style:hidden flex flex-col rounded-[20px] border border-line bg-card px-5 pt-4 pb-1 focus-visible:outline-none md:px-7">
            <p className={cn(detail, "pb-2")}>
              {s.chapters.length} chapters, {ready} ready in this demo
            </p>
            <ul>
              {s.chapters.map((chapter) =>
                chapter === lesson.title ? (
                  <li key={chapter}>
                    <details open className="group border-t border-line">
                      <summary className="flex cursor-pointer list-none items-center gap-4 py-3.5 focus-visible:outline-3 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
                        <div className="flex-1">
                          <p className={name}>{chapter}</p>
                          <p className={detail}>
                            {lesson.parts.length} parts, {formatTime(total)}
                          </p>
                        </div>
                        <ChevronDown aria-hidden className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
                      </summary>
                      <ol aria-label={`Parts of ${chapter}`} className="flex flex-col gap-2.5 pb-4 md:pl-1">
                        {lesson.parts.map((part, i) => (
                          <li key={part.title} className="flex items-center gap-4 md:gap-5" data-seconds={part.seconds}>
                            <Stop state={isPassed(progress, i) ? "done" : "next"} className="size-7 md:size-8" color={t.color} />
                            <span className="flex-1 text-body leading-tight text-pretty">{part.title}</span>
                            <span className={cn(detail, "shrink-0 tabular-nums")}>{formatTime(part.seconds)}</span>
                          </li>
                        ))}
                      </ol>
                      <Link
                        href={lesson.href}
                        className={cn(buttonVariants(), "lift mb-4 h-11 rounded-xl px-5 text-body font-semibold text-white hover:opacity-90", t.button)}
                      >
                        Open the lesson
                      </Link>
                    </details>
                  </li>
                ) : (
                  <li key={chapter} className={row}>
                    <Kind kind="lesson" color={t.color} />
                    <div>
                      <p className={cn(name, "font-normal")}>{chapter}</p>
                      <p className={detail}>Not in this demo</p>
                    </div>
                  </li>
                ),
              )}
              {s.chapters.includes(lesson.title) && (
                <li className={row}>
                  <Kind kind="test" color={t.color} />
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
