"use client";

import { BookOpenCheck, HeartHandshake, PenLine } from "lucide-react";
import { IconTile } from "@/components/sample-screen";
import { useInView } from "@/components/landing/use-in-view";
import { cn } from "@/lib/utils";

const PROMISES = [
  { icon: PenLine, title: "Written in our own words", text: "Lessons follow the syllabus, explained simply. Nothing copied from a textbook." },
  { icon: BookOpenCheck, title: "Checked by a subject teacher", text: "Every lesson and saved answer will be checked before a student sees it." },
  { icon: HeartHandshake, title: "A mentor for hard days", text: "If a student sounds stressed or stuck, a real person will step in." },
];

/** What people do behind the AI. A promise for the pilot, not a claim about today. */
export function Teachers() {
  const [ref, seen] = useInView<HTMLDivElement>();
  return (
    <div ref={ref} data-testid="teachers" className="flex flex-col gap-3">
      {PROMISES.map(({ icon, title, text }, i) => (
        <div
          key={title}
          className={cn("flex gap-4 rounded-[20px] border border-line bg-card p-5 shadow-lift", seen ? "nudge-in" : "invisible motion-reduce:visible")}
          style={{ animationDelay: `${i * 150}ms` }}
        >
          <IconTile icon={icon} />
          <div>
            <p className="font-heading text-h2 leading-tight font-semibold">{title}</p>
            <p className="text-body text-pretty text-muted-foreground">{text}</p>
          </div>
        </div>
      ))}
      <p className="mt-2 rounded-[20px] bg-ink-wash p-5 text-body font-semibold text-pretty text-ink md:text-h2">
        We don&rsquo;t promise marks or ranks. We promise clear lessons and real help when you need it.
      </p>
    </div>
  );
}
