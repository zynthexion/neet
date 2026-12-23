import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS = ["You", "A parent", "Your stage", "First test", "Your plan"];

/** Where a new student is in getting started. */
export function StartSteps({ at }: { at: number }) {
  return (
    <ol aria-label="Getting started" className="flex flex-wrap items-center gap-x-1.5 gap-y-2 text-small font-semibold">
      {STEPS.map((s, i) => (
        <li key={s} aria-current={i === at ? "step" : undefined} className="flex items-center gap-1.5">
          {i > 0 && <span aria-hidden className={cn("h-0.5 w-4 rounded-full md:w-6", i <= at ? "bg-ink" : "bg-line")} />}
          <span
            className={cn(
              "flex items-center gap-1.5 rounded-full py-0.5 pr-2.5 pl-1",
              i < at ? "text-ink" : i === at ? "bg-ink text-white" : "text-muted-foreground",
            )}
          >
            <span aria-hidden className={cn("grid size-5 place-items-center rounded-full text-[0.75rem]", i < at ? "bg-ink-wash" : i === at ? "bg-white/20" : "bg-muted")}>
              {i < at ? <Check className="size-3" strokeWidth={3} /> : i + 1}
            </span>
            {s}
          </span>
        </li>
      ))}
    </ol>
  );
}
