"use client";

import { SampleLabel } from "@/components/sample-label";
import { STATUS_WORD, StatusMark, type Status } from "@/components/status-mark";
import { useInView } from "@/components/landing/use-in-view";
import { cn } from "@/lib/utils";

type Item = { kind: string; title: string; minutes: number };
type Props = {
  today: { before: Item; after: Item; tomorrow: string };
  chapters: { title: string; status: Status }[];
};

/** Today's plan, and the Biology roadmap with each chapter's status. Sample data. */
export function PlanDemo({ today, chapters }: Props) {
  const [ref, seen] = useInView<HTMLDivElement>();
  const steps = [today.before, { kind: "Lesson", title: "Cell: The Unit of Life", minutes: 4 }, today.after];
  return (
    <div ref={ref} data-testid="plan-demo" className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 rounded-[20px] border border-line bg-card p-5 shadow-lift md:p-6">
        <div className="flex items-center justify-between gap-3">
          <p className="font-heading text-h2 font-semibold">Today</p>
          <SampleLabel />
        </div>
        <ol className="flex flex-col gap-2">
          {steps.map((s, i) => (
            <li
              key={s.title}
              className={cn("flex items-center gap-3 rounded-xl px-3 py-2", i === 1 ? "bg-bio-wash" : "bg-secondary", seen && "nudge-in")}
              style={{ animationDelay: `${i * 120}ms` }}
            >
              <span className="w-20 shrink-0 text-small font-semibold text-muted-foreground">{s.kind}</span>
              <span className="flex-1 leading-tight font-semibold">{s.title}</span>
              <span className="text-small text-muted-foreground">{s.minutes} min</span>
            </li>
          ))}
        </ol>
        <p className="text-small text-muted-foreground">Tomorrow: {today.tomorrow}</p>
      </div>
      <div className="flex flex-col gap-1 rounded-[20px] border border-line bg-card p-5 shadow-lift md:p-6">
        <p className="mb-2 font-heading text-h2 font-semibold text-bio-deep">Biology roadmap</p>
        <ul className="flex flex-col">
          {chapters.map((c, i) => (
            <li key={c.title} data-status={c.status} className="flex items-center gap-3 border-t border-line py-2 first:border-t-0">
              <span className={cn("inline-flex", seen && "pop")} style={{ ["--i" as string]: i }}>
                <StatusMark status={c.status} className="size-7" color="var(--bio)" />
              </span>
              <span className="flex-1 leading-tight">{c.title}</span>
              <span className={cn("text-small", c.status === "revise" ? "font-semibold text-chem-deep" : "text-muted-foreground")}>
                {STATUS_WORD[c.status]}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
