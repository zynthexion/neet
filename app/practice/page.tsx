import { heading, item, lead, SampleScreen, Score, small, card } from "@/components/sample-screen";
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
      <div className="flex flex-1 flex-col justify-center gap-8">
        <div className="flex flex-col gap-3">
          <h1 className={heading}>Practise what you just learned</h1>
          <p className={lead}>The practice sets and tests do not open in this demo.</p>
        </div>
        <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
          <section className={cn(card, part)}>
            <h2 className={partTitle}>Practice sets</h2>
            <ul className={part}>
              {sets.map(({ title, status }) => (
                <li key={title}>
                  <p className={item}>{title}</p>
                  <p className={small}>{status}</p>
                </li>
              ))}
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
                <Score key={s.subject} name={s.subject} correct={s.correct} questions={s.questions} />
              ))}
            </ul>
          </section>
        </div>
      </div>
    </SampleScreen>
  );
}
