import { GoTo, heading, lead, SampleScreen, small, card } from "@/components/sample-screen";
import sample from "@/content/sample.json";
import { cn } from "@/lib/utils";

const { each, first, later, question } = sample.diagnostic;
const topics = first.length + later.length;

export default function DiagnosticPage() {
  return (
    <SampleScreen title="First test">
      <div className="enter grid flex-1 content-center gap-8 lg:grid-cols-2 lg:items-center lg:gap-16">
        <div className="flex flex-col gap-3">
          <h1 className={heading}>Let&rsquo;s find where to start.</h1>
          <p className={lead}>
            {topics * each} Biology questions from {topics} topics. Your answers decide what comes first in your roadmap.
          </p>
        </div>
        <section className={cn(card, "flex flex-col gap-4")}>
          <div className="flex items-center justify-between gap-3">
            <p className={small}>Question 1 of {topics * each}</p>
            <p className="rounded-full bg-bio-wash px-3 py-0.5 text-small font-semibold text-bio-deep">Biology</p>
          </div>
          <div aria-hidden className="h-2 overflow-hidden rounded-full bg-bio-wash">
            <div className="fill-x h-full rounded-full bg-bio" style={{ width: `${100 / (topics * each)}%` }} />
          </div>
          <h2 className="font-heading text-h2 leading-tight font-semibold text-balance md:text-[1.75rem]">{question.text}</h2>
          <ul className="flex flex-col gap-2.5">
            {question.options.map((option, i) => (
              <li
                key={option}
                className={cn(
                  "rounded-xl border bg-background px-5 py-3 text-body font-semibold md:text-h2",
                  i === question.chosen ? "border-2 border-ink bg-ink-wash" : "border-line",
                )}
              >
                {option}
                {i === question.chosen && <span className="sr-only"> (chosen)</span>}
              </li>
            ))}
          </ul>
          <GoTo href="/diagnostic/result">Go to the result</GoTo>
          <p className={small}>This demo shows one question only.</p>
        </section>
      </div>
    </SampleScreen>
  );
}
