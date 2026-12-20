import { GoTo, heading, lead, SampleScreen, small } from "@/components/sample-screen";
import sample from "@/content/sample.json";
import { cn } from "@/lib/utils";

const { each, first, later, question } = sample.diagnostic;
const topics = first.length + later.length;

export default function DiagnosticPage() {
  return (
    <SampleScreen title="First test">
      <div className="grid flex-1 content-center gap-8 lg:grid-cols-2 lg:items-center lg:gap-16">
        <div className="flex flex-col gap-3">
          <h1 className={heading}>Let&rsquo;s find where to start.</h1>
          <p className={lead}>
            {topics * each} Biology questions from {topics} topics. Your answers decide what comes first in your roadmap.
          </p>
        </div>
        <section className="flex flex-col gap-5 md:gap-[2.4vh]">
          <p className={small}>Question 1 of {topics * each}</p>
          <h2 className="text-2xl leading-tight font-semibold text-balance md:text-4xl">{question.text}</h2>
          <ul className="flex flex-col gap-3">
            {question.options.map((option, i) => (
              <li
                key={option}
                className={cn(
                  "rounded-2xl border-3 bg-card px-5 py-3 text-xl font-semibold md:px-6 md:py-[1.5vh] md:text-3xl",
                  i === question.chosen ? "border-ink" : "border-transparent",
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
