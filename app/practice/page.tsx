import { GoTo, heading, item, lead, SampleScreen, Score, small, card } from "@/components/sample-screen";
import { TONE, tone } from "@/lib/subject-tone";
import { cn } from "@/lib/utils";
import sample from "@/content/sample.json";

const { sets, mock } = sample.practice;
const correct = mock.reduce((sum, s) => sum + s.correct, 0);
const questions = mock.reduce((sum, s) => sum + s.questions, 0);
const part = "flex flex-col gap-5";
const partTitle = "font-heading text-h2 leading-none font-semibold";

export default function PracticePage() {
  return (
    <SampleScreen title="Practice and tests">
      <div className="enter flex flex-1 flex-col justify-center gap-8">
        <div className="flex flex-col gap-3">
          <h1 className={heading}>Practise what you just learned</h1>
          <p className={lead}>The practice sets don&rsquo;t open in this demo. The Cell chapter test works.</p>
          <GoTo href="/test">Take the Cell test</GoTo>
        </div>
        <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
          <section className={cn(card, part)}>
            <h2 className={partTitle}>Practice sets</h2>
            <ul className={part}>
              {sets.map(({ title, status }) => {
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
          <section className={cn(card, part)}>
            <div className="flex flex-col gap-2">
              <h2 className={partTitle}>Last full test</h2>
              <p className={small}>
                {correct} of {questions} questions correct
              </p>
            </div>
            <ul className={part}>
              {mock.map((s) => (
                <Score key={s.subject} name={s.subject} correct={s.correct} questions={s.questions} tone={tone(s.subject)} />
              ))}
            </ul>
          </section>
        </div>
      </div>
    </SampleScreen>
  );
}
