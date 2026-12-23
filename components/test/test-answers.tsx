"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Minus, RotateCcw, Square, X } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Smartboard } from "@/components/smartboard";
import { useVoice } from "@/components/use-voice";
import { NoTest, SampleBanner } from "@/components/test/test-report";
import { useFinished } from "@/components/test/use-finished";
import { STORE, marksFor, minutes, outcome, type Finished, type Outcome, type Response, type TestQuestion } from "@/lib/test";
import { cn } from "@/lib/utils";

type Tab = "all" | Outcome;
const TABS: [Tab, string][] = [
  ["all", "All"],
  ["correct", "Correct"],
  ["wrong", "Wrong"],
  ["unattempted", "Unattempted"],
];
const LOOK: Record<Outcome, { icon: typeof Check; text: string; wash: string; label: string }> = {
  correct: { icon: Check, text: "text-bio-deep", wash: "bg-bio-wash", label: "Right" },
  wrong: { icon: X, text: "text-chem-deep", wash: "bg-chem-wash", label: "Wrong" },
  unattempted: { icon: Minus, text: "text-muted-foreground", wash: "bg-muted", label: "Left blank" },
};

type Props = { all: TestQuestion[]; sample: Finished; presenter: boolean; name: string };

export function TestAnswers({ all, sample, presenter, name }: Props) {
  const finished = useFinished(all, sample, presenter, STORE, true);
  const [tab, setTab] = useState<Tab>("all");
  const [open, setOpen] = useState<string | null>(null);
  const voice = useVoice();
  if (finished === null) return null;
  if (finished === "none") return <NoTest />;

  const rows = finished.questions.map((q, i) => ({ q, r: finished.responses[i], o: outcome(q, finished.responses[i]), n: i + 1 }));
  const count = (t: Tab) => rows.filter((x) => t === "all" || x.o === t).length;
  const shown = rows.filter((x) => tab === "all" || x.o === tab);

  const explain = (q: TestQuestion, r: Response) => {
    if (open === q.id) {
      voice.stop();
      setOpen(null);
      return;
    }
    setOpen(q.id);
    const line = r.choice !== null ? q.voice[r.choice] : null;
    if (line) voice.play(line, { chime: true });
    else voice.stop();
  };

  return (
    <div className="enter flex flex-col gap-5 md:gap-6">
      {finished.sample && <SampleBanner name={name} presenter={presenter} />}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="font-heading text-[2.25rem] leading-[1.05] font-semibold md:text-display">Answers</h1>
        <Link href={`/test/report${presenter ? "?presenter=1" : ""}`} className="text-body font-semibold text-ink underline underline-offset-4">
          Back to the report
        </Link>
      </div>
      <div role="tablist" aria-label="Show" className="flex gap-1 overflow-x-auto rounded-xl bg-muted p-1">
        {TABS.map(([t, name]) => (
          <button
            key={t}
            role="tab"
            type="button"
            data-tab={t}
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={cn(
              "flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-small font-semibold whitespace-nowrap md:text-body",
              tab === t ? "bg-card text-foreground shadow-sm" : "text-muted-foreground",
            )}
          >
            {name} <span className="rounded-full bg-foreground/10 px-1.5 tabular-nums">{count(t)}</span>
          </button>
        ))}
      </div>

      <ol role="tabpanel" className="flex flex-col gap-4">
        {shown.map(({ q, r, o, n }) => {
          const look = LOOK[o];
          const Icon = look.icon;
          const marks = marksFor(o);
          const line = r.choice !== null ? q.voice[r.choice] : null;
          const isOpen = open === q.id;
          return (
            <li key={q.id} data-testid="answer-card" data-outcome={o} className="flex flex-col gap-4 rounded-[20px] border border-line bg-card p-5 md:p-6">
              <div className="flex flex-wrap items-center gap-2 text-small font-semibold">
                <span className={cn("flex items-center gap-1 rounded-full px-2.5 py-0.5", look.wash, look.text)}>
                  <Icon aria-hidden className="size-4" strokeWidth={3} /> {look.label}
                </span>
                <span data-testid="card-marks" className={cn("rounded-full px-2.5 py-0.5", look.wash, look.text)}>
                  {marks > 0 ? `+${marks}` : marks < 0 ? `−${-marks}` : "0"} {Math.abs(marks) === 1 ? "mark" : "marks"}
                </span>
                <span className="text-muted-foreground">Question {n}</span>
              </div>
              <h2 className="font-heading text-h2 leading-tight font-semibold text-balance">{q.question}</h2>
              <dl className="grid gap-2 text-body sm:grid-cols-2">
                <div className={cn("rounded-xl px-3.5 py-2.5", o === "wrong" ? "bg-chem-wash" : "bg-muted/70")}>
                  <dt className="text-small text-muted-foreground">Your answer</dt>
                  <dd className="font-semibold">{r.choice !== null ? q.options[r.choice] : "Not answered"}</dd>
                </div>
                <div className="rounded-xl bg-bio-wash px-3.5 py-2.5">
                  <dt className="text-small text-bio-deep">Correct answer</dt>
                  <dd className="font-semibold text-bio-deep">{q.options[q.answer]}</dd>
                </div>
              </dl>
              <p className="text-body text-pretty">{q.why}</p>
              <ul className="flex flex-wrap gap-x-4 gap-y-1 text-small text-muted-foreground">
                <li>{q.chapter}</li>
                <li className="capitalize">{q.difficulty}</li>
                <li>{minutes(r.seconds)} on this question</li>
              </ul>
              <Button
                variant="outline"
                aria-expanded={isOpen}
                onClick={() => explain(q, r)}
                className="h-11 self-start rounded-xl border-ink/40 px-4 text-body font-semibold text-ink"
              >
                {isOpen ? "Close" : "Explain this to me"}
              </Button>
              {isOpen && (
                <div data-testid="explain" className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-center gap-2 text-small font-semibold">
                    <span className="rounded-full bg-ink-wash px-3 py-0.5 text-ink">Doubt helper</span>
                    <span className="rounded-full border border-foreground/40 px-3 py-0.5 text-muted-foreground">Saved answer</span>
                  </div>
                  <div>
                    <Smartboard
                      board={{ title: "Let's go through it", steps: [q.question, `Answer: ${q.options[q.answer]}`, q.why] }}
                      saved
                      voiceStatus={line ? voice.status : "off"}
                      voiceProgress={voice.progress}
                    />
                  </div>
                  {line ? (
                    <div className="flex flex-col gap-2">
                      <p data-testid="explain-display" className="text-body text-pretty md:text-h2">{line.display}</p>
                      <div className="flex gap-3 text-small font-semibold text-ink md:text-body">
                        {voice.status === "speaking" || voice.status === "preparing" ? (
                          <button type="button" onClick={voice.stop} className="flex items-center gap-1.5">
                            <Square aria-hidden className="size-4" /> Stop
                          </button>
                        ) : (
                          <button type="button" onClick={() => voice.play(line, { chime: true })} className="flex items-center gap-1.5">
                            <RotateCcw aria-hidden className="size-4" /> Play again
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <p data-testid="explain-text" className="text-small text-muted-foreground md:text-body">
                      No spoken explanation for this one yet, so here it is in writing.
                    </p>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>
      {shown.length === 0 && <p className="text-body text-muted-foreground">None here.</p>}
      <Link href="/test" className={cn(buttonVariants({ variant: "outline" }), "h-12 self-start rounded-xl px-6 text-body font-semibold")}>
        Take another test
      </Link>
    </div>
  );
}
