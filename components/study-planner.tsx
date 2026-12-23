"use client";

import { useState } from "react";
import { SampleLabel } from "@/components/sample-label";
import { HOURS, makePlan, MONTHS, SYLLABUS_CHAPTERS, TARGETS, type Choice } from "@/lib/plan";
import { cn } from "@/lib/utils";

const targetName = (t: number) => (t === 650 ? "650 or more" : `About ${t}`);
const hoursName = (h: number) => (h === 4 ? "4 or more" : h === 1 ? "1 hour" : `${h} hours`);
const monthsName = (m: number) => (m === 6 ? "6 months" : m === 12 ? "1 year" : "2 years");

/** What the student is aiming for and how much time they have, and the plan that follows. Saves nothing. */
export function StudyPlanner({ first }: { first: string[] }) {
  const [choice, setChoice] = useState<Choice>({ target: 550, hours: 3, months: 12 });
  const plan = makePlan(choice);
  const set = <K extends keyof Choice>(key: K) => (value: Choice[K]) => setChoice((c) => ({ ...c, [key]: value }));

  return (
    <section aria-labelledby="planner" data-testid="planner" className="flex flex-col gap-5 rounded-[20px] border border-line bg-card p-5 md:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="planner" className="font-heading text-h2 font-semibold md:text-h1">
          Plan your preparation
        </h2>
        <SampleLabel />
      </div>

      <Choices label="What mark are you aiming for? (out of 720)" values={TARGETS} chosen={choice.target} name={targetName} onPick={set("target")} />
      <Choices label="How many hours a day can you study?" values={HOURS} chosen={choice.hours} name={hoursName} onPick={set("hours")} />
      <Choices label="How long until the exam?" values={MONTHS} chosen={choice.months} name={monthsName} onPick={set("months")} />

      <div aria-live="polite" data-testid="plan" className="flex flex-col gap-4 rounded-2xl bg-bio-wash p-4 text-bio-deep md:p-5">
        <p className="font-heading text-h2 leading-tight font-semibold">
          About {plan.perWeek} chapters a week for {plan.studyWeeks} weeks, then {plan.revisionWeeks} weeks of revision.
        </p>
        <ul className="grid grid-cols-3 gap-2" aria-label="A day">
          {[
            ["New lesson", plan.day.lesson],
            ["Practice", plan.day.practice],
            ["Revise", plan.day.revise],
          ].map(([name, minutes]) => (
            <li key={name} className="flex flex-col rounded-xl bg-card px-3 py-2 text-foreground">
              <span className="font-heading text-body font-semibold whitespace-nowrap md:text-h2">{minutes} min</span>
              <span className="text-small text-muted-foreground">{name}</span>
            </li>
          ))}
        </ul>
        <p className="text-body">
          First: {first.join(", ")}, the topics from your test that need the most time. Then the rest of the{" "}
          {SYLLABUS_CHAPTERS} or so chapters.
        </p>
        {plan.tight && (
          <p data-testid="tight" className="rounded-xl bg-card px-4 py-3 text-body text-chem-deep">
            That&rsquo;s a lot for {hoursName(choice.hours).toLowerCase()} a day. More time each day, or a longer runway, makes it easier.
          </p>
        )}
      </div>
      <p className="text-small text-muted-foreground md:text-body">A plan to aim with, not a promise of marks. Nothing here is saved.</p>
    </section>
  );
}

type ChoicesProps<T extends number> = {
  label: string;
  values: readonly T[];
  chosen: T;
  name: (v: T) => string;
  onPick: (v: T) => void;
};

function Choices<T extends number>({ label, values, chosen, name, onPick }: ChoicesProps<T>) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-body font-semibold">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {values.map((v) => (
          <button
            key={v}
            type="button"
            aria-pressed={v === chosen}
            onClick={() => onPick(v)}
            className={cn(
              "h-11 rounded-xl border px-4 text-body font-semibold transition-colors focus-visible:outline-3 focus-visible:outline-ring",
              v === chosen ? "border-ink bg-ink text-white" : "border-line bg-background hover:bg-ink-wash",
            )}
          >
            {name(v)}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
