"use client";

import Link from "next/link";
import { GoTo, heading, lead, card } from "@/components/sample-screen";
import { SampleLabel } from "@/components/sample-label";
import { STATUS_WORD, type Status } from "@/components/status-mark";
import { buttonVariants } from "@/components/ui/button";
import { useFinished } from "@/components/test/use-finished";
import { useStage } from "@/components/start/use-stage";
import { buildRoadmap } from "@/lib/roadmap";
import { FIRST_STORE, score, type Finished, type StageChoice, type TestQuestion } from "@/lib/test";
import { TONE, tone } from "@/lib/subject-tone";
import { cn } from "@/lib/utils";

type Props = {
  all: TestQuestion[];
  sample: { choice: StageChoice; finished: Finished };
  stages: { id: string; name: string }[];
  tags: { id: string; name: string }[];
  /** Meera's chapter statuses (sample data). */
  statuses: Record<string, Status>;
  live: { title: string; href: string };
  name: string;
};

/** The order of chapters for this student: from their stage, tags and first test. */
export function MyRoadmap({ all, sample, stages, tags, statuses, live, name }: Props) {
  const mine = useFinished(all, sample.finished, false, FIRST_STORE);
  const [picked, , chosen] = useStage(sample.choice);
  if (mine === null) return null;
  // Meera's, unless this tab has a stage or a finished first test of its own.
  const isSample = mine === "none" && !chosen;
  const choice = isSample ? sample.choice : picked;
  const questions = mine === "none" ? sample.finished.ids.map((id) => all.find((q) => q.id === id)!) : mine.questions;
  const responses = mine === "none" ? sample.finished.responses : mine.responses;
  const tested = !(mine === "none" && chosen);
  const s = score(questions, responses);
  const weak = tested ? s.chapters.filter((c) => c.correct < c.asked).sort((a, b) => a.share - b.share).map((c) => c.name) : [];
  const map = buildRoadmap(choice.stage, choice.tags, weak);
  const stage = stages.find((x) => x.id === choice.stage) ?? stages[0];
  const tagNames = choice.tags.map((t) => tags.find((x) => x.id === t)?.name).filter(Boolean);

  return (
    <div className="enter grid flex-1 gap-8 lg:grid-cols-[1fr_1.4fr] lg:gap-14">
      <section className="flex flex-col gap-5 lg:sticky lg:top-6 lg:self-start">
        {isSample && (
          <div className="self-start">
            <SampleLabel />
          </div>
        )}
        <h1 className={heading}>{isSample ? `${name}'s roadmap` : "Your roadmap"}</h1>
        <p className={lead} data-testid="roadmap-stage">
          {stage.name}
          {tagNames.length ? `, ${tagNames.join(", ").toLowerCase()}` : ""}. {map.steps.length} chapters in this order.
        </p>
        <ul className="flex flex-col gap-2.5" data-testid="roadmap-why">
          {map.why.map((w) => (
            <li key={w} className="flex gap-3 text-body text-pretty">
              <span aria-hidden className="mt-2.5 h-1.5 w-4 shrink-0 rounded-full bg-ink" />
              {w}
            </li>
          ))}
        </ul>
        {map.extras.map((x) => (
          <div key={x.title} className={cn(card, "flex flex-col gap-1 border-ink/20 bg-ink-wash p-4 md:p-5")} data-testid="roadmap-extra">
            <h2 className="font-heading text-h2 font-semibold">{x.title}</h2>
            <p className="text-body text-pretty">{x.detail}</p>
          </div>
        ))}
        <p className="text-small text-muted-foreground md:text-body">
          The chapter order and which chapters carry more questions are our estimate, not yet checked by a teacher.
        </p>
        <div className="flex flex-wrap gap-3">
          <GoTo href="/home">Go to today&rsquo;s plan</GoTo>
          <GoTo href="/start/stage" quiet>
            Change my stage
          </GoTo>
        </div>
      </section>

      <ol className="flex flex-col" data-testid="roadmap-steps">
        {map.steps.map((st, i) => {
          const t = TONE[tone(st.subject)];
          const isLive = st.title === live.title;
          const status = isSample && !isLive ? (statuses[st.title] ?? "todo") : undefined;
          return (
            <li key={st.title} data-step={st.title} className="relative flex gap-4 pb-4 last:pb-0">
              {i < map.steps.length - 1 && <span aria-hidden className="absolute top-10 bottom-0 left-[1.1875rem] w-0.5 bg-line" />}
              <span
                aria-hidden
                className={cn(
                  "relative z-10 grid size-10 shrink-0 place-items-center rounded-full font-heading text-h2 font-semibold",
                  i === 0 ? "bg-ink text-white" : cn("border-2 bg-card", t.border, t.text),
                )}
              >
                {i + 1}
              </span>
              <div className={cn("flex flex-1 flex-col gap-2 rounded-2xl border bg-card p-4", i === 0 ? "border-ink border-2" : "border-line")}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={cn("rounded-full px-2.5 py-0.5 text-small font-semibold", t.wash, t.text)}>{st.subject}</span>
                  {i === 0 && <span className="rounded-full bg-ink px-2.5 py-0.5 text-small font-semibold text-white">Start here</span>}
                  {status && <span className="text-small font-semibold text-muted-foreground">{STATUS_WORD[status]}</span>}
                </div>
                <p className="text-body leading-tight font-semibold md:text-[1.1875rem]">{st.title}</p>
                {st.reasons.length > 0 && <p className="text-small text-muted-foreground">{st.reasons.join(", ")}</p>}
                {isLive && (
                  <Link
                    href={live.href}
                    className={cn(buttonVariants(), "h-10 self-start rounded-xl bg-ink px-4 text-body font-semibold text-white hover:bg-ink/90")}
                  >
                    Open the lesson
                  </Link>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
