import { GoTo, heading, lead, SampleScreen, Score, card } from "@/components/sample-screen";
import { cn } from "@/lib/utils";
import sample from "@/content/sample.json";
import { HOME } from "@/lib/routes";
import { StudyPlanner } from "@/components/study-planner";

const { student, diagnostic } = sample;
const { each, first, later } = diagnostic;
const all = [...first, ...later];
const correct = all.reduce((sum, t) => sum + t.correct, 0);
const list = "flex flex-col gap-4";
const listTitle = "font-heading text-h2 font-semibold";

/** Why today's roadmap looks the way it does. */
export default function DiagnosticResultPage() {
  return (
    <SampleScreen title="First test result">
      <div className="enter grid flex-1 gap-8 lg:grid-cols-2 lg:items-center lg:gap-16">
        <section className="flex flex-col gap-5 md:gap-8">
          <h1 className={heading}>Start with the cell.</h1>
          <p className={lead}>
            {student.name} got {correct} of {all.length * each} Biology questions right. The topics with the fewest right answers come first. Tell us your aim and your time, and we&rsquo;ll plan the rest.
          </p>
          <GoTo href={HOME}>See today&rsquo;s plan</GoTo>
        </section>
        <div className="flex flex-col gap-4">
          <section className={cn(card, list)}>
            <h2 className={listTitle}>These come first</h2>
            <ul className={list}>
              {first.map((t) => (
                <Score key={t.topic} name={t.topic} correct={t.correct} questions={each} note={t.plan} tone="bio" />
              ))}
            </ul>
          </section>
          <section className={cn(card, list)}>
            <h2 className={listTitle}>A good start, so these come later</h2>
            <ul className={list}>
              {later.map((t) => (
                <Score key={t.topic} name={t.topic} correct={t.correct} questions={each} tone="bio" />
              ))}
            </ul>
          </section>
        </div>
        <div className="lg:col-span-2">
          <StudyPlanner first={first.map((t) => t.topic)} />
        </div>
      </div>
    </SampleScreen>
  );
}
