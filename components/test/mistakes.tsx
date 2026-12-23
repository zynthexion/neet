"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, X } from "lucide-react";
import { SampleBanner } from "@/components/test/test-report";
import { useFinished } from "@/components/test/use-finished";
import { Button, buttonVariants } from "@/components/ui/button";
import { STORE, outcome, type Finished, type TestQuestion } from "@/lib/test";
import { cn } from "@/lib/utils";

type Props = { all: TestQuestion[]; sample: Finished; name: string };

/** Every question missed or left blank in the last test, to try again or revise. Nothing is saved. */
export function Mistakes({ all, sample, name }: Props) {
  const finished = useFinished(all, sample, false, STORE, true);
  // This visit's second tries, by question id. Kept on this screen only.
  const [tries, setTries] = useState<Record<string, number>>({});
  const [open, setOpen] = useState<string | null>(null);
  if (finished === null) return null;
  if (finished === "none") return null;

  const missed = finished.questions
    .map((q, i) => ({ q, r: finished.responses[i], o: outcome(q, finished.responses[i]) }))
    .filter((x) => x.o !== "correct");
  const wrong = missed.filter((x) => x.o === "wrong").length;
  const fixed = missed.filter((x) => tries[x.q.id] === x.q.answer).length;
  const whose = finished.sample ? `${name}’s` : "your";

  return (
    <div className="enter flex flex-col gap-5 md:gap-6">
      {finished.sample && <SampleBanner name={name} presenter={false} />}
      <div className="flex flex-col gap-2">
        <h1 className="font-heading text-[2.25rem] leading-[1.05] font-semibold md:text-display">Mistakes to revise</h1>
        <p className="text-body text-pretty text-muted-foreground md:text-h2" data-testid="mistakes-summary">
          {missed.length === 0
            ? `No mistakes in ${whose} last test.`
            : `${missed.length} from ${whose} last test: ${wrong} wrong, ${missed.length - wrong} left blank.`}
          {fixed > 0 && ` ${fixed} right on a second try.`}
        </p>
      </div>
      {missed.length === 0 && (
        <Link href="/test" className={cn(buttonVariants(), "h-12 self-start rounded-xl bg-ink px-6 text-body font-semibold text-white hover:bg-ink/90")}>
          Take another test
        </Link>
      )}

      <ol className="grid items-start gap-4 lg:grid-cols-2">
        {missed.map(({ q, r, o }) => {
          const tried = tries[q.id];
          const isOpen = open === q.id;
          const right = tried === q.answer;
          return (
            <li key={q.id} data-testid="mistake" data-outcome={o} className="flex flex-col gap-3.5 rounded-[20px] border border-line bg-card p-5 md:p-6">
              <div className="flex flex-wrap items-center gap-2 text-small font-semibold">
                <span className={cn("rounded-full px-2.5 py-0.5", o === "wrong" ? "bg-chem-wash text-chem-deep" : "bg-muted text-muted-foreground")}>
                  {o === "wrong" ? "Wrong" : "Left blank"}
                </span>
                <span className="text-muted-foreground">{q.topic}</span>
              </div>
              <h2 className="font-heading text-h2 leading-tight font-semibold text-balance">{q.question}</h2>
              {!isOpen && (
                <p className="text-body text-muted-foreground">
                  {o === "wrong" ? `Answered: ${q.options[r.choice!]}` : "Not answered"}
                </p>
              )}

              {isOpen && (
                <div role="radiogroup" aria-label="Your answer" className="flex flex-col gap-2">
                  {q.options.map((option, i) => {
                    const picked = tried === i;
                    return (
                      <button
                        key={option}
                        type="button"
                        role="radio"
                        aria-checked={picked}
                        disabled={tried !== undefined}
                        onClick={() => setTries((t) => ({ ...t, [q.id]: i }))}
                        className={cn(
                          "flex items-center justify-between gap-3 rounded-xl border-2 px-4 py-2.5 text-left text-body font-semibold disabled:cursor-default",
                          tried === undefined && "border-line hover:border-ink/40",
                          tried !== undefined && i === q.answer && "border-bio bg-bio-wash text-bio-deep",
                          picked && !right && "border-chem bg-chem-wash text-chem-deep",
                          tried !== undefined && !picked && i !== q.answer && "border-line opacity-60",
                        )}
                      >
                        {option}
                        {tried !== undefined && i === q.answer && <Check aria-label="Right answer" className="size-5" strokeWidth={3} />}
                        {picked && !right && <X aria-label="Your answer" className="size-5" strokeWidth={3} />}
                      </button>
                    );
                  })}
                </div>
              )}
              {tried !== undefined && (
                <p className="text-body text-pretty" data-testid="try-result">
                  <span className={cn("font-semibold", right ? "text-bio-deep" : "text-chem-deep")}>{right ? "Right this time. " : "Not yet. "}</span>
                  {q.why}
                </p>
              )}

              <div className="mt-auto flex flex-wrap gap-2.5 pt-1">
                {!isOpen && (
                  <Button onClick={() => setOpen(q.id)} className="h-11 rounded-xl bg-ink px-4 text-body font-semibold text-white hover:bg-ink/90">
                    Try again
                  </Button>
                )}
                {isOpen && tried !== undefined && !right && (
                  <Button
                    variant="outline"
                    onClick={() =>
                      setTries((t) => {
                        const next = { ...t };
                        delete next[q.id];
                        return next;
                      })
                    }
                    className="h-11 rounded-xl border-ink/40 px-4 text-body font-semibold text-ink"
                  >
                    Try once more
                  </Button>
                )}
                {q.slide && (
                  <Link
                    href={`/test/revise?slide=${q.slide}&from=mistakes`}
                    className={cn(buttonVariants({ variant: "outline" }), "h-11 rounded-xl border-ink/40 px-4 text-body font-semibold text-ink")}
                  >
                    Revise this slide
                  </Link>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      <p className="text-small text-muted-foreground md:text-body">Second tries stay on this screen. Nothing is saved.</p>
    </div>
  );
}
