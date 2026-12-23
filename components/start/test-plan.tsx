"use client";

import { Clock, ListChecks, Scale } from "lucide-react";
import { GoTo } from "@/components/sample-screen";
import { useStage } from "@/components/start/use-stage";
import { FIRST_TOTAL, FILLED, filledFor } from "@/lib/first-test";
import { SECONDS_PER_QUESTION } from "@/lib/test-config";
import type { StageChoice, TestQuestion } from "@/lib/test";
import { TONE, tone } from "@/lib/subject-tone";
import { cn } from "@/lib/utils";

type Props = { stages: { id: string; name: string }[]; tests: Record<string, TestQuestion[]>; fallback: StageChoice };

/** What the first test covers, for the stage picked. */
export function TestPlan({ stages, tests, fallback }: Props) {
  const [choice] = useStage(fallback);
  const qs = tests[choice.stage] ?? tests[fallback.stage];
  const stage = stages.find((s) => s.id === choice.stage) ?? stages[0];
  const filled = filledFor(tests[choice.stage] ? choice.stage : fallback.stage);
  const chapters = [...new Map([...filled, ...qs].map((q) => [q.chapter, q.subject])).entries()];
  const facts = [
    [ListChecks, `${FIRST_TOTAL} questions`, `${chapters.length} chapters, one question on each screen`],
    [Clock, `${(FIRST_TOTAL * SECONDS_PER_QUESTION) / 60} minutes`, "One clock for the whole test"],
    [Scale, "NEET marking", "+4 right, −1 wrong, 0 left blank"],
  ] as const;

  return (
    <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr] lg:gap-6">
      <section className="flex flex-col gap-4 rounded-[20px] border border-line bg-card p-5 md:p-7">
        <h2 className="font-heading text-h2 font-semibold" data-testid="plan-stage">For {stage.name}</h2>
        <ul className="flex flex-col gap-2.5">
          {chapters.map(([chapter, subject]) => {
            const t = TONE[tone(subject)];
            return (
              <li key={chapter} className="flex items-center gap-3">
                <span className={cn("rounded-full px-2.5 py-0.5 text-small font-semibold", t.wash, t.text)}>{subject}</span>
                <span className="text-body font-semibold">{chapter}</span>
              </li>
            );
          })}
        </ul>
        <p className="text-small text-muted-foreground md:text-body" data-testid="plan-demo-note">
          For this demo, questions 1 to {FILLED} are filled in as sample answers; you answer the last {qs.length}. Not yet checked by a
          teacher.
        </p>
      </section>
      <section className="flex flex-col gap-4">
        <ul className="flex flex-col gap-3">
          {facts.map(([Icon, big, small]) => (
            <li key={big} className="flex items-center gap-3.5 rounded-2xl border border-line bg-card p-4">
              <Icon aria-hidden className="size-6 text-ink" />
              <span>
                <span className="block text-body font-semibold">{big}</span>
                <span className="text-small text-muted-foreground">{small}</span>
              </span>
            </li>
          ))}
        </ul>
        <GoTo href="/diagnostic">Start the test</GoTo>
      </section>
    </div>
  );
}
