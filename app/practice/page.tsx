import Link from "next/link";
import { GoTo, heading, item, lead, SampleScreen, Score, small, card } from "@/components/sample-screen";
import { PilotLabel } from "@/components/pilot-label";
import { TONE } from "@/lib/subject-tone";
import { percent } from "@/lib/test";
import { sampleLast } from "@/lib/test-bank";
import { cn } from "@/lib/utils";
import sample from "@/content/sample.json";

const { student, practice } = sample;
const part = "flex flex-col gap-5";
const partTitle = "font-heading text-h2 leading-none font-semibold";

export default function PracticePage() {
  return (
    <SampleScreen title="Practice and tests">
      <div className="enter flex flex-1 flex-col justify-center gap-8">
        <div className="flex flex-col gap-3">
          <h1 className={heading}>Practise what you just learned</h1>
          <p className={lead}>The Cell chapter test works: timed, with NEET marking, a report and an answer key.</p>
          <GoTo href="/test">Take the Cell test</GoTo>
        </div>
        <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
          <section className={cn(card, part)}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className={partTitle}>Practice sets</h2>
              <PilotLabel />
            </div>
            <ul className={part}>
              {practice.sets.map(({ title, status }) => {
                // The sets are named by topic; motion is Physics, the rest are Biology.
                const t = TONE[/motion/i.test(title) ? "phy" : "bio"];
                return (
                  <li key={title} className="flex items-start gap-3.5">
                    <span aria-hidden className={cn("mt-1 size-3.5 shrink-0 rounded-full", t.fill)} />
                    <div>
                      <p className={item}>{title}</p>
                      <p className={small}>{status}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
          <section className={cn(card, part)} data-testid="practice-last">
            <div className="flex flex-col gap-2">
              <h2 className={partTitle}>{student.name}&rsquo;s last chapter test</h2>
              <p className={small}>
                Cell: {sampleLast.marks} of {sampleLast.maxMarks} marks, {sampleLast.correct} of {sampleLast.total} right, accuracy{" "}
                {percent(sampleLast.accuracy)}
              </p>
            </div>
            <ul className={part}>
              {sampleLast.topics.map((t) => (
                <Score key={t.name} name={t.name} correct={t.correct} questions={t.asked} tone="bio" />
              ))}
            </ul>
            <Link href="/test/report" className="self-start text-body font-semibold text-ink underline underline-offset-4">
              See the full report
            </Link>
          </section>
        </div>
      </div>
    </SampleScreen>
  );
}
