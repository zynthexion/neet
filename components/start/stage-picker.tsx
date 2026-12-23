"use client";

import { Check } from "lucide-react";
import { GoTo } from "@/components/sample-screen";
import { useStage } from "@/components/start/use-stage";
import type { StageChoice } from "@/lib/test";
import { cn } from "@/lib/utils";

type Props = {
  stages: { id: string; name: string; who: string; plan: string }[];
  tags: { id: string; name: string }[];
  fallback: StageChoice;
};

/** Pick a stage and any tags. Kept in this tab only, to shape the first test and the roadmap. */
export function StagePicker({ stages, tags, fallback }: Props) {
  const [choice, set] = useStage(fallback);
  const toggle = (id: string) =>
    set({ ...choice, tags: choice.tags.includes(id) ? choice.tags.filter((t) => t !== id) : [...choice.tags, id] });

  return (
    <div className="flex flex-col gap-6">
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 font-heading text-h2 font-semibold">Where are you now?</legend>
        <div role="radiogroup" className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {stages.map((s) => {
            const on = choice.stage === s.id;
            return (
              <button
                key={s.id}
                type="button"
                role="radio"
                aria-checked={on}
                data-stage={s.id}
                onClick={() => set({ ...choice, stage: s.id })}
                className={cn(
                  "flex flex-col gap-1.5 rounded-[20px] border-2 bg-card p-4 text-left transition-colors focus-visible:outline-3 focus-visible:outline-ring md:p-5",
                  on ? "border-ink bg-ink-wash" : "border-line hover:border-ink/40",
                )}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="font-heading text-h2 leading-tight font-semibold">{s.name}</span>
                  <span aria-hidden className={cn("grid size-6 place-items-center rounded-full border-2", on ? "border-ink bg-ink text-white" : "border-foreground/25")}>
                    {on && <Check className="size-3.5" strokeWidth={3} />}
                  </span>
                </span>
                <span className="text-body text-muted-foreground">{s.who}</span>
                <span className="text-small font-semibold text-ink">Plan: {s.plan}</span>
              </button>
            );
          })}
        </div>
      </fieldset>
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 font-heading text-h2 font-semibold">Anything else? (optional)</legend>
        <div className="flex flex-wrap gap-2.5">
          {tags.map((t) => {
            const on = choice.tags.includes(t.id);
            return (
              <button
                key={t.id}
                type="button"
                aria-pressed={on}
                onClick={() => toggle(t.id)}
                className={cn(
                  "flex items-center gap-2 rounded-full border-2 px-4 py-2 text-body font-semibold",
                  on ? "border-ink bg-ink-wash text-ink" : "border-line bg-card hover:border-ink/40",
                )}
              >
                {on && <Check aria-hidden className="size-4" strokeWidth={3} />}
                {t.name}
              </button>
            );
          })}
        </div>
      </fieldset>
      <GoTo href="/start/plan">Next: your first test</GoTo>
    </div>
  );
}
