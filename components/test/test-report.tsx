"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { SampleLabel } from "@/components/sample-label";
import { useFinished } from "@/components/test/use-finished";
import { STRONG, TIME_BANDS, WEAK } from "@/lib/test-config";
import { DIFFICULTIES, STORE, minutes, percent, score, type Area, type Finished, type TestQuestion } from "@/lib/test";
import { cn } from "@/lib/utils";

const card = "flex flex-col gap-4 rounded-[20px] border border-line bg-card p-5 md:p-7";
const title = "font-heading text-h2 leading-none font-semibold";
const small = "text-small text-muted-foreground md:text-body";
const signed = (n: number) => (n < 0 ? `−${-n}` : `${n}`);

type Props = { all: TestQuestion[]; sample: Finished; presenter: boolean; name: string };

export function TestReport({ all, sample, presenter, name }: Props) {
  const finished = useFinished(all, sample, presenter, STORE, true);
  if (finished === null) return null;
  if (finished === "none") return <NoTest />;
  const s = score(finished.questions, finished.responses);
  const q = presenter ? "?presenter=1" : "";

  return (
    <div className="enter flex flex-col gap-4 md:gap-6">
      {finished.sample && <SampleBanner name={name} presenter={presenter} />}
      <h1 className="font-heading text-[2.25rem] leading-[1.05] font-semibold md:text-display">
        {finished.sample ? `${name}'s test report` : "Your test report"}
      </h1>

      <div className="grid gap-4 md:grid-cols-2 md:gap-6">
        {/* 1. Score */}
        <section aria-labelledby="score-h" className={card} data-testid="score">
          <h2 id="score-h" className={title}>Score</h2>
          <p className="flex items-baseline gap-2">
            <span data-testid="marks" className={cn("font-heading text-[3.5rem] leading-none font-bold tabular-nums", s.marks < 0 ? "text-chem-deep" : "text-bio-deep")}>
              {signed(s.marks)}
            </span>
            <span className="text-h2 text-muted-foreground">/ {s.maxMarks}</span>
          </p>
          <p className="rounded-xl bg-chem-wash px-4 py-2.5 text-body font-semibold text-chem-deep" data-testid="marks-lost">
            Marks lost to wrong answers: {s.marksLost}
          </p>
          <ul className={cn(small, "flex flex-wrap gap-x-5 gap-y-1")}>
            <li>{s.correct} right: +{s.correct * 4}</li>
            <li>{s.wrong} wrong: {signed(-s.wrong)}</li>
            <li>{s.unattempted} left blank: 0</li>
          </ul>
        </section>

        {/* 2. Accuracy */}
        <section aria-labelledby="accuracy-h" className={card}>
          <h2 id="accuracy-h" className={title}>Accuracy</h2>
          <p data-testid="accuracy" className="font-heading text-[3.5rem] leading-none font-bold tabular-nums text-ink">
            {percent(s.accuracy)}
          </p>
          <p className={small}>
            {s.correct} right out of {s.attempted} attempted
          </p>
          <div className="flex flex-col gap-1.5">
            <p className="text-body font-semibold" data-testid="attempted">
              Attempted {s.attempted} of {s.total}
            </p>
            <div className="h-2.5 overflow-hidden rounded-full bg-muted" aria-hidden>
              <div className="fill-x h-full rounded-full bg-ink" style={{ width: `${(s.attempted / s.total) * 100}%` }} />
            </div>
          </div>
        </section>
      </div>

      {/* 3. Time */}
      <section aria-labelledby="time-h" className={card}>
        <h2 id="time-h" className={title}>Time</h2>
        <div className="flex flex-wrap gap-x-10 gap-y-2">
          <p className={small}>
            Total <span data-testid="time-total" className="block font-heading text-h1 font-semibold text-foreground">{minutes(s.seconds)}</span>
          </p>
          <p className={small}>
            Average per question <span data-testid="time-average" className="block font-heading text-h1 font-semibold text-foreground">{minutes(s.average)}</span>
          </p>
        </div>
        <div className="overflow-x-auto">
          <table data-testid="time-table" className="w-full min-w-[20rem] border-separate border-spacing-y-1.5 text-left text-body">
            <thead className={small}>
              <tr>
                <th className="font-semibold">Time on a question</th>
                <th className="w-24 text-center font-semibold">Right</th>
                <th className="w-24 text-center font-semibold">Wrong</th>
              </tr>
            </thead>
            <tbody>
              {(
                [
                  ["fast", "Too fast", `under ${TIME_BANDS.fast} s`],
                  ["ideal", "Ideal", `${TIME_BANDS.fast}–${TIME_BANDS.ideal} s`],
                  ["over", "Overtime", `over ${TIME_BANDS.ideal} s`],
                ] as const
              ).map(([key, name, range]) => (
                <tr key={key} data-pace={key}>
                  <th scope="row" className="rounded-l-xl bg-muted/70 px-3 py-2 font-semibold">
                    {name} <span className="text-small font-normal text-muted-foreground">{range}</span>
                  </th>
                  <td className="bg-bio-wash text-center font-heading text-h2 font-semibold text-bio-deep">{s.time[key].correct}</td>
                  <td className="rounded-r-xl bg-chem-wash text-center font-heading text-h2 font-semibold text-chem-deep">{s.time[key].wrong}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className={small}>Questions left blank aren&rsquo;t in this table.</p>
      </section>

      {/* 4. Difficulty */}
      <section aria-labelledby="diff-h" className={card}>
        <h2 id="diff-h" className={title}>By difficulty</h2>
        <ul className="flex flex-col gap-3">
          {DIFFICULTIES.map((d) => {
            const t = s.byDifficulty[d];
            const n = t.correct + t.wrong + t.unattempted;
            return (
              <li key={d} data-difficulty={d} className="grid grid-cols-[4.5rem_1fr] items-center gap-3">
                <span className="text-body font-semibold capitalize">{d}</span>
                {n ? (
                  <div className="flex h-8 overflow-hidden rounded-lg" role="img" aria-label={`${d}: ${t.correct} right, ${t.wrong} wrong, ${t.unattempted} left blank`}>
                    {(
                      [
                        [t.correct, "bg-bio text-white"],
                        [t.wrong, "bg-chem text-white"],
                        [t.unattempted, "bg-muted text-muted-foreground"],
                      ] as const
                    ).map(([v, c], i) =>
                      v ? (
                        <span key={i} className={cn("grid place-items-center text-small font-bold", c)} style={{ width: `${(v / n) * 100}%` }}>
                          {v}
                        </span>
                      ) : null,
                    )}
                  </div>
                ) : (
                  <span className={small}>No {d} questions in this test</span>
                )}
              </li>
            );
          })}
        </ul>
        <ul className={cn(small, "flex flex-wrap gap-x-4")} aria-hidden>
          <li className="flex items-center gap-1.5"><span className="size-3 rounded-sm bg-bio" /> Right</li>
          <li className="flex items-center gap-1.5"><span className="size-3 rounded-sm bg-chem" /> Wrong</li>
          <li className="flex items-center gap-1.5"><span className="size-3 rounded-sm bg-muted" /> Left blank</li>
        </ul>
      </section>

      {/* 5. Strengths and weak areas */}
      <section aria-labelledby="areas-h" className={card}>
        <h2 id="areas-h" className={title}>Strengths and weak areas</h2>
        <div className="grid gap-5 md:grid-cols-2">
          <Areas name="Chapters" areas={s.chapters} />
          <Areas name="Topics" areas={s.topics} />
        </div>
      </section>

      {/* 6. What to do next */}
      <section aria-labelledby="next-h" className={cn(card, "border-ink/30 bg-ink-wash/50")} data-testid="next">
        <h2 id="next-h" className={title}>What to do next</h2>
        {s.next.length ? (
          <ol className="grid gap-3 md:grid-cols-3">
            {s.next.map((n, i) => (
              <li key={n.topic} className="flex flex-col gap-3 rounded-xl border border-line bg-card p-4">
                <p className="font-heading text-body font-bold text-ink">{i + 1}.</p>
                <p className="text-body leading-tight font-semibold">{n.topic}</p>
                <p className={small}>
                  Missed {n.missed} of {n.asked}, in {n.chapter}
                </p>
                {n.slide && (
                  <Link
                    href={`/test/revise?slide=${n.slide}${presenter ? "&presenter=1" : ""}`}
                    className={cn(buttonVariants(), "mt-auto h-11 rounded-xl bg-ink text-body font-semibold text-white hover:bg-ink/90")}
                  >
                    Revise this slide
                  </Link>
                )}
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-body">Nothing missed. Take another test when more chapters are ready.</p>
        )}
      </section>

      <div className="flex flex-wrap gap-3">
        <Link href={`/test/answers${q}`} className={cn(buttonVariants(), "h-12 rounded-xl bg-ink px-6 text-body font-semibold text-white hover:bg-ink/90")}>
          See every answer <ArrowRight className="size-5" />
        </Link>
        {!presenter && s.correct < s.total && (
          <Link href="/mistakes" className={cn(buttonVariants({ variant: "outline" }), "h-12 rounded-xl px-6 text-body font-semibold")}>
            Try my mistakes again
          </Link>
        )}
        <Link href="/test" className={cn(buttonVariants({ variant: "outline" }), "h-12 rounded-xl px-6 text-body font-semibold")}>
          Take another test
        </Link>
      </div>
    </div>
  );
}

function Areas({ name, areas }: { name: string; areas: Area[] }) {
  return (
    <div className="flex flex-col gap-3">
      <h3 className="text-body font-semibold text-muted-foreground">{name}</h3>
      <ul className="flex flex-col gap-3" data-testid={`areas-${name.toLowerCase()}`}>
        {areas.map((a) => {
          const verdict = !a.enough ? null : a.share >= STRONG ? "Strong" : a.share < WEAK ? "Weak" : "Getting there";
          return (
            <li key={a.name} className="flex flex-col gap-1.5">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-body leading-tight font-semibold">{a.name}</span>
                <span className="shrink-0 text-small text-muted-foreground">
                  {a.correct} of {a.asked} right
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
                <div className={cn("fill-x h-full rounded-full", verdict === "Weak" ? "bg-chem" : "bg-bio")} style={{ width: `${a.share * 100}%` }} />
              </div>
              <p
                data-verdict={verdict ?? "few"}
                className={cn(
                  "self-start text-small font-semibold",
                  verdict === "Strong" ? "text-bio-deep" : verdict === "Weak" ? "text-chem-deep" : "text-muted-foreground",
                )}
              >
                {verdict ?? "Not enough questions yet"}
              </p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Before a test in this tab: the sample student's last test, labelled, with a way to take one. */
export function SampleBanner({ name, presenter }: { name: string; presenter: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2" data-testid="sample-banner">
      {!presenter && <SampleLabel />}
      <p className="text-body text-muted-foreground">
        {name}&rsquo;s last Cell test.{" "}
        <Link href="/test" className="font-semibold text-ink underline underline-offset-4">
          Take a test yourself
        </Link>
      </p>
    </div>
  );
}

export function NoTest() {
  return (
    <div className="flex flex-col items-start gap-4 py-10">
      <h1 className="font-heading text-h1 font-semibold">No test taken yet</h1>
      <p className="text-body text-muted-foreground">Results stay in this browser tab only. Take a test to see them here.</p>
      <Link href="/test" className={cn(buttonVariants(), "h-12 rounded-xl bg-ink px-6 text-body font-semibold text-white hover:bg-ink/90")}>
        Take a test
      </Link>
    </div>
  );
}
