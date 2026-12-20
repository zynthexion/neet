import { heading, item, lead, SampleScreen, Score, small } from "@/components/sample-screen";
import sample from "@/content/sample.json";

const { sets, mock } = sample.practice;
const correct = mock.reduce((sum, s) => sum + s.correct, 0);
const questions = mock.reduce((sum, s) => sum + s.questions, 0);
const part = "flex flex-col gap-5 md:gap-7";
const partTitle = "font-heading text-3xl leading-none font-bold md:text-5xl";

export default function PracticePage() {
  return (
    <SampleScreen title="Practice and tests">
      <div className="flex flex-1 flex-col justify-center gap-8 md:gap-[6vh]">
        <div className="flex flex-col gap-3">
          <h1 className={heading}>Practise what you just learned</h1>
          <p className={lead}>The practice sets and tests do not open in this demo.</p>
        </div>
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
          <section className={part}>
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
          <section className={part}>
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
