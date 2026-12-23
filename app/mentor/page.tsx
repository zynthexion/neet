import type { Metadata } from "next";
import Link from "next/link";
import { CalendarX2, ClipboardCheck, MessageSquareText, PhoneCall, RotateCcw, Target } from "lucide-react";
import { heading, lead, SampleScreen, card, small } from "@/components/sample-screen";
import { PilotLabel } from "@/components/pilot-label";
import sample from "@/content/sample.json";
import { percent } from "@/lib/test";
import { sampleLast } from "@/lib/test-bank";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Mentor view" };

const { student, week, subjects } = sample;

// Every signal is worked out from the same sample data as Home, the test report and the parent report.
const missed = week.minutes.filter((d) => d.minutes === 0).map((d) => d.day);
const weakest = [...sampleLast.topics].sort((a, b) => a.share - b.share)[0];
const revise = subjects.flatMap((s) =>
  s.chapters.flatMap((c) => (c.topics ?? []).filter((t) => t.status === "revise").map((t) => `${t.title} (${c.title})`)),
);
const lowAccuracy = sampleLast.accuracy !== null && sampleLast.accuracy < 0.6;

const signals = [
  { icon: CalendarX2, title: `Missed ${missed.length} days this week`, detail: missed.join(" and "), flag: missed.length >= 2 },
  {
    icon: Target,
    title: `Last test: ${sampleLast.marks} of ${sampleLast.maxMarks}, accuracy ${percent(sampleLast.accuracy)}`,
    detail: `${sampleLast.marksLost} marks lost to wrong answers. Weakest: ${weakest.name}, ${weakest.correct} of ${weakest.asked}.`,
    flag: lowAccuracy,
  },
  { icon: RotateCcw, title: `${revise.length} topics marked Revise`, detail: revise.join(", "), flag: revise.length > 0 },
  {
    icon: ClipboardCheck,
    title: `${week.lessons.finished} of ${week.lessons.planned} lessons finished`,
    detail: `${week.doubts.answered + week.doubts.teacher} doubts asked, ${week.doubts.teacher} sent to a subject teacher.`,
    flag: false,
  },
];
const flagged = signals.filter((s) => s.flag).length;

const actions = [
  { icon: PhoneCall, title: "Call the parent", detail: "A short call about the missed days, with the parent report open." },
  { icon: RotateCcw, title: `Set a revision of ${weakest.name.toLowerCase()}`, detail: "It goes into tomorrow's plan, before the new lesson." },
  { icon: MessageSquareText, title: `Send ${student.name} a note`, detail: "A few words of encouragement, from the mentor by name." },
];

/** What a mentor sees for one student who needs help. Study signals only: nothing about feelings or private messages. */
export default function MentorPage() {
  return (
    <SampleScreen title="Mentor view">
      <div className="enter grid flex-1 gap-6 lg:grid-cols-[1.25fr_1fr] lg:gap-10">
        <section className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <h1 className={heading}>{student.name} needs a check-in.</h1>
            <p className={lead} data-testid="mentor-summary">
              {flagged} of {signals.length} study signals this week say so. {student.class}, {student.exam}.
            </p>
          </div>
          <ul className="flex flex-col gap-3" data-testid="mentor-signals">
            {signals.map(({ icon: Icon, title, detail, flag }) => (
              <li
                key={title}
                data-flag={flag}
                className={cn("flex gap-3.5 rounded-2xl border bg-card p-4", flag ? "border-chem/40" : "border-line")}
              >
                <span
                  aria-hidden
                  className={cn("grid size-10 shrink-0 place-items-center rounded-xl", flag ? "bg-chem-wash text-chem-deep" : "bg-bio-wash text-bio-deep")}
                >
                  <Icon className="size-5" />
                </span>
                <div className="flex flex-col gap-0.5">
                  <p className="text-body leading-snug font-semibold">
                    {title}
                    {flag && <span className="sr-only"> (needs attention)</span>}
                  </p>
                  <p className="text-small text-pretty text-muted-foreground md:text-body">{detail}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className={small}>
            Signals come from study only: time, tests and lessons. A mentor never sees voice recordings or private doubts.
          </p>
        </section>

        <section className="flex flex-col gap-4">
          <div className={cn(card, "flex flex-col gap-4")}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-heading text-h2 font-semibold">What the mentor can do</h2>
              <PilotLabel />
            </div>
            <ul className="flex flex-col gap-3.5">
              {actions.map(({ icon: Icon, title, detail }) => (
                <li key={title} className="flex gap-3">
                  <Icon aria-hidden className="mt-0.5 size-5 shrink-0 text-ink" />
                  <div>
                    <p className="text-body font-semibold">{title}</p>
                    <p className="text-small text-muted-foreground md:text-body">{detail}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <div className={cn(card, "flex flex-col gap-3")}>
            <h2 className="font-heading text-h2 font-semibold">See for yourself</h2>
            <ul className="flex flex-wrap gap-x-5 gap-y-2 text-body font-semibold text-ink">
              <li>
                <Link href="/test/report" className="underline underline-offset-4">Test report</Link>
              </li>
              <li>
                <Link href="/report" className="underline underline-offset-4">Parent report</Link>
              </li>
              <li>
                <Link href="/roadmap" className="underline underline-offset-4">Roadmap</Link>
              </li>
            </ul>
          </div>
        </section>
      </div>
    </SampleScreen>
  );
}
