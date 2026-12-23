"use client";

import { GoTo, heading, lead, Score, card } from "@/components/sample-screen";
import { SampleLabel } from "@/components/sample-label";
import { StudyPlanner } from "@/components/study-planner";
import { useFinished } from "@/components/test/use-finished";
import { useStage } from "@/components/start/use-stage";
import { FIRST_STORE, percent, score, type Finished, type StageChoice, type TestQuestion } from "@/lib/test";
import { cn } from "@/lib/utils";

type Props = {
  all: TestQuestion[];
  sample: { choice: StageChoice; finished: Finished };
  stages: { id: string; name: string }[];
  name: string;
  presenter: boolean;
};

const list = "flex flex-col gap-4";
const listTitle = "font-heading text-h2 font-semibold";

/** The first test's result, from this tab's taps; or, before any test, Meera's (sample data). */
export function FirstResult({ all, sample, stages, name, presenter }: Props) {
  const mine = useFinished(all, sample.finished, false, FIRST_STORE);
  const [picked] = useStage(sample.choice);
  if (mine === null) return null;
  const isSample = presenter || mine === "none";
  const finished = isSample ? sample.finished : null;
  const questions = finished ? finished.ids.map((id) => all.find((q) => q.id === id)!) : (mine as Exclude<typeof mine, "none" | null>).questions;
  const responses = finished ? finished.responses : (mine as Exclude<typeof mine, "none" | null>).responses;
  const stage = stages.find((s) => s.id === (isSample ? sample.choice.stage : picked.stage)) ?? stages[0];
  const s = score(questions, responses);
  const weak = s.topics.filter((t) => t.correct < t.asked).sort((a, b) => a.share - b.share);
  const strong = s.topics.filter((t) => t.correct === t.asked);
  const who = isSample ? name : "You";

  return (
    <div className="enter grid flex-1 gap-6 lg:grid-cols-2 lg:gap-12">
      <section className="flex flex-col gap-5">
        {isSample && (
          <div className="self-start">
            <SampleLabel />
          </div>
        )}
        <h1 className={heading}>{weak.length ? `Start with ${weak[0].name.toLowerCase()}.` : "A strong start."}</h1>
        <p className={lead} data-testid="first-summary">
          {who} scored {s.marks < 0 ? `−${-s.marks}` : s.marks} of {s.maxMarks}: {s.correct} right, {s.wrong} wrong, {s.unattempted} left blank.
          Accuracy {percent(s.accuracy)}. Stage: {stage.name}.
        </p>
        <p className="text-body text-pretty text-muted-foreground">
          The topics with the most misses come first in the roadmap. A short test can&rsquo;t predict an exam mark, so we
          don&rsquo;t.
        </p>
        <GoTo href="/roadmap">See my roadmap</GoTo>
      </section>
      <div className="flex flex-col gap-4">
        {weak.length > 0 && (
          <section className={cn(card, list)}>
            <h2 className={listTitle}>These come first</h2>
            <ul className={list} data-testid="first-weak">
              {weak.map((t) => (
                <Score key={t.name} name={t.name} correct={t.correct} questions={t.asked} tone="chem" />
              ))}
            </ul>
          </section>
        )}
        {strong.length > 0 && (
          <section className={cn(card, list)}>
            <h2 className={listTitle}>Going well</h2>
            <ul className={list}>
              {strong.map((t) => (
                <Score key={t.name} name={t.name} correct={t.correct} questions={t.asked} tone="bio" />
              ))}
            </ul>
          </section>
        )}
      </div>
      <div className="lg:col-span-2">
        <StudyPlanner first={weak.map((t) => t.name)} />
      </div>
    </div>
  );
}
