"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bookmark, Check, ChevronLeft, ChevronRight, Clock, LayoutGrid, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SECONDS_PER_QUESTION } from "@/lib/test-config";
import type { Filled } from "@/lib/first-test";
import { EMPTY, STORE, type Finished, type Response, type TestQuestion } from "@/lib/test";
import { TONE, tone } from "@/lib/subject-tone";
import { cn } from "@/lib/utils";

type Chapters = { subject: string; chapters: { title: string; count: number }[] }[];
type Props = { questions: TestQuestion[]; chapters: Chapters; reviewed: boolean };

export function TestFlow({ questions, chapters, reviewed }: Props) {
  const [picked, setPicked] = useState<string[] | null>(null);
  const asked = useMemo(() => (picked ? questions.filter((q) => picked.includes(q.chapter)) : []), [picked, questions]);
  return picked ? (
    <Runner questions={asked} store={STORE} next="/test/report" />
  ) : (
    <Picker chapters={chapters} reviewed={reviewed} onStart={setPicked} />
  );
}

/* ---------- 1. Pick chapters ---------- */

function Picker({ chapters, reviewed, onStart }: { chapters: Chapters; reviewed: boolean; onStart: (titles: string[]) => void }) {
  const ready = chapters.flatMap((s) => s.chapters.filter((c) => c.count > 0).map((c) => c.title));
  const [chosen, setChosen] = useState<string[]>(ready);
  const count = chapters.flatMap((s) => s.chapters).filter((c) => chosen.includes(c.title)).reduce((n, c) => n + c.count, 0);
  const toggle = (title: string) => setChosen((c) => (c.includes(title) ? c.filter((t) => t !== title) : [...c, title]));

  return (
    <div className="enter flex flex-col gap-6 md:gap-8">
      <div className="flex flex-col gap-3">
        <h1 className="font-heading text-[2.25rem] leading-[1.05] font-semibold text-balance md:text-display">Chapter test</h1>
        <p className="max-w-[38rem] text-body text-pretty text-muted-foreground md:text-h2">
          Pick the chapters to test. One minute for each question, NEET marking: +4 right, −1 wrong, 0 left blank.
        </p>
        {!reviewed && (
          <p data-testid="unreviewed" className="self-start rounded-full border border-ink/40 bg-ink-wash px-3 py-0.5 text-small font-semibold text-ink">
            Not yet checked by a teacher
          </p>
        )}
      </div>
      <div className="grid gap-4 lg:grid-cols-3 lg:gap-6">
        {chapters.map((s) => {
          const t = TONE[tone(s.subject)];
          return (
            <fieldset key={s.subject} className="flex flex-col gap-3 rounded-[20px] border border-line bg-card p-5">
              <legend className={cn("float-left mb-1 font-heading text-h2 font-semibold", t.text)}>{s.subject}</legend>
              <ul className="clear-left flex flex-col gap-2">
                {s.chapters.map((c) => {
                  const on = chosen.includes(c.title);
                  return (
                    <li key={c.title}>
                      <button
                        type="button"
                        aria-pressed={on}
                        disabled={c.count === 0}
                        onClick={() => toggle(c.title)}
                        className={cn(
                          "flex w-full items-center gap-3 rounded-xl border-2 px-3.5 py-2.5 text-left transition-colors focus-visible:outline-3 focus-visible:outline-ring",
                          c.count === 0 ? "border-transparent bg-muted/60 text-muted-foreground" : on ? cn("border-current", t.wash, t.text) : "border-line hover:border-foreground/30",
                        )}
                      >
                        <span
                          aria-hidden
                          className={cn("grid size-5 shrink-0 place-items-center rounded-md border-2", on ? cn("border-transparent text-white", t.fill) : "border-current/40")}
                        >
                          {on && <Check className="size-3.5" strokeWidth={3} />}
                        </span>
                        <span className="flex-1 text-body leading-tight font-semibold">{c.title}</span>
                        <span className="shrink-0 text-small">{c.count ? `${c.count} questions` : "No questions yet"}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </fieldset>
          );
        })}
      </div>
      <div className="sticky bottom-0 -mx-5 bg-background/90 px-5 py-3 backdrop-blur md:static md:mx-0 md:bg-transparent md:p-0 md:backdrop-blur-none">
      <Button
        data-testid="start"
        disabled={count === 0}
        onClick={() => onStart(chosen)}
        className="h-13 self-start rounded-xl bg-ink px-6 text-body font-semibold text-white hover:bg-ink/90"
      >
        {count ? `Start test: ${count} questions, ${(count * SECONDS_PER_QUESTION) / 60} minutes` : "Pick a chapter with questions"}
      </Button>
      </div>
    </div>
  );
}

/* ---------- 2. The test ---------- */

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

type RunnerProps = {
  questions: TestQuestion[];
  store: string;
  next: "/test/report" | "/diagnostic/result";
  /** Questions already filled in before these (sample data): numbered first, locked, and not saved. */
  filled?: Filled[];
};

/** One question per screen against one clock. On submit the taps go to this tab's `store`, then to `next`. */
export function Runner({ questions, store, next, filled = [] }: RunnerProps) {
  const router = useRouter();
  // With filled-in questions, the clock is near the end: the student's own questions, plus a minute.
  const total = (questions.length + (filled.length ? 1 : 0)) * SECONDS_PER_QUESTION;
  const offset = filled.length;
  const count = offset + questions.length;
  const [peek, setPeek] = useState<Filled | null>(null);
  const [responses, setResponses] = useState<Response[]>(() => questions.map(() => ({ ...EMPTY })));
  const [at, setAt] = useState(0);
  const [left, setLeft] = useState(total);
  const [palette, setPalette] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const started = useRef(0);
  // When the current question was opened: its time is added when the student moves on.
  const entered = useRef(0);
  const done = useRef(false);

  /** Adds the time on the current question so far, and restarts its clock. */
  const bank = useCallback((list: Response[]) => {
    const now = Date.now();
    const spent = (now - entered.current) / 1000;
    entered.current = now;
    return list.map((r, i) => (i === at ? { ...r, seconds: r.seconds + spent } : r));
  }, [at]);

  const submit = useCallback(() => {
    if (done.current) return;
    done.current = true;
    const finished: Finished = {
      ids: questions.map((q) => q.id),
      responses: bank(responses).map((r) => ({ ...r, seconds: Math.round(r.seconds) })),
    };
    sessionStorage.setItem(store, JSON.stringify(finished));
    router.push(next);
  }, [bank, questions, responses, router, store, next]);

  useEffect(() => {
    started.current = entered.current = Date.now();
  }, []);

  // The whole test has one clock. At zero, it hands itself in.
  useEffect(() => {
    const tick = setInterval(() => {
      const remaining = Math.max(0, total - Math.floor((Date.now() - started.current) / 1000));
      setLeft(remaining);
    }, 250);
    return () => clearInterval(tick);
  }, [total]);
  useEffect(() => {
    if (left === 0) submit();
  }, [left, submit]);

  const go = (next: number) => {
    setResponses(bank(responses));
    setAt(Math.max(0, Math.min(questions.length - 1, next)));
    setPeek(null);
    setPalette(false);
  };
  const set = (change: Partial<Response>) => setResponses((list) => list.map((r, i) => (i === at ? { ...r, ...change } : r)));

  const q = questions[at];
  const r = responses[at];
  const answered = responses.filter((x) => x.choice !== null).length + filled.filter((f) => f.outcome !== "unattempted").length;
  const marked = responses.filter((x) => x.marked).length;
  const low = left <= 60;

  return (
    <div className="flex flex-1 flex-col gap-5 md:gap-6">
      <div className="flex items-center gap-3">
        <p className="mr-auto text-body font-semibold">
          Question {offset + at + 1} <span className="text-muted-foreground">of {count}</span>
        </p>
        <p
          role="timer"
          aria-label={`Time left ${clock(left)}`}
          data-testid="timer"
          className={cn("flex items-center gap-1.5 rounded-full px-3 py-1 font-heading text-h2 leading-none font-semibold tabular-nums", low ? "bg-chem-wash text-chem-deep" : "bg-bio-wash text-bio-deep")}
        >
          <Clock aria-hidden className="size-5" />
          {clock(left)}
        </p>
        <Button variant="outline" onClick={() => setPalette(true)} className="h-10 rounded-xl px-3 lg:hidden" aria-label="All questions">
          <LayoutGrid className="size-5" />
        </Button>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-bio-wash" aria-hidden>
        <div className="h-full rounded-full bg-bio transition-[width]" style={{ width: `${(answered / count) * 100}%` }} />
      </div>

      <div className="grid flex-1 gap-6 lg:grid-cols-[1fr_18rem] lg:gap-8">
        <section aria-labelledby="question" className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center gap-2 text-small font-semibold text-muted-foreground">
            <span className="rounded-full bg-bio-wash px-2.5 py-0.5 text-bio-deep">{q.chapter}</span>
            {r.marked && (
              <span className="flex items-center gap-1 rounded-full bg-ink-wash px-2.5 py-0.5 text-ink">
                <Bookmark aria-hidden className="size-3.5" /> Marked for review
              </span>
            )}
          </div>
          <h2 id="question" key={q.id} className="enter font-heading text-[1.625rem] leading-tight font-semibold text-balance md:text-[2rem]">
            {q.question}
          </h2>
          <div role="radiogroup" aria-labelledby="question" className="flex flex-col gap-2.5">
            {q.options.map((o, i) => {
              const on = r.choice === i;
              return (
                <button
                  key={o}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => set({ choice: i })}
                  className={cn(
                    "flex min-h-14 items-center gap-3.5 rounded-xl border-2 px-4 py-3 text-left text-body font-semibold transition-colors focus-visible:outline-3 focus-visible:outline-ring md:text-h2",
                    on ? "border-ink bg-ink-wash text-ink" : "border-line bg-card hover:border-ink/40",
                  )}
                >
                  <span
                    aria-hidden
                    className={cn("grid size-8 shrink-0 place-items-center rounded-full border-2 font-heading text-body", on ? "border-ink bg-ink text-white" : "border-foreground/25")}
                  >
                    {"ABCD"[i]}
                  </span>
                  {o}
                </button>
              );
            })}
          </div>
          {r.choice !== null && (
            <button type="button" onClick={() => set({ choice: null })} className="self-start text-small font-semibold text-muted-foreground underline underline-offset-4">
              Clear my answer
            </button>
          )}

          <div className="mt-auto flex flex-wrap items-center gap-2.5 border-t border-line pt-4">
            <Button variant="outline" disabled={at === 0} onClick={() => go(at - 1)} className="h-12 rounded-xl px-4 text-body font-semibold">
              <ChevronLeft className="size-5" /> Previous
            </Button>
            <Button
              variant="outline"
              aria-pressed={r.marked}
              onClick={() => set({ marked: !r.marked })}
              className={cn("h-12 rounded-xl px-4 text-body font-semibold", r.marked && "border-ink bg-ink-wash text-ink")}
            >
              <Bookmark className={cn("size-5", r.marked && "fill-current")} /> {r.marked ? "Marked" : "Mark for review"}
            </Button>
            {at < questions.length - 1 ? (
              <Button onClick={() => go(at + 1)} className="ml-auto h-12 rounded-xl bg-ink px-5 text-body font-semibold text-white hover:bg-ink/90">
                Next <ChevronRight className="size-5" />
              </Button>
            ) : (
              <Button onClick={() => setConfirm(true)} className="ml-auto h-12 rounded-xl bg-ink px-5 text-body font-semibold text-white hover:bg-ink/90">
                Submit test
              </Button>
            )}
          </div>
        </section>

        {/* The palette: a side column on a laptop, a sheet on a phone. */}
        {palette && <button type="button" aria-label="Close" onClick={() => setPalette(false)} className="fixed inset-0 z-30 bg-foreground/30 lg:hidden" />}
        <aside
          aria-label="All questions"
          data-testid="palette"
          className={cn(
            "flex flex-col gap-4 rounded-[20px] border border-line bg-card p-5 lg:sticky lg:top-6 lg:self-start",
            palette ? "fixed inset-x-0 bottom-0 z-40 rounded-b-none shadow-lift" : "max-lg:hidden",
          )}
        >
          <div className="flex items-center justify-between">
            <p className="font-heading text-h2 font-semibold">Questions</p>
            <button type="button" aria-label="Close" onClick={() => setPalette(false)} className="-m-2 rounded-lg p-2 lg:hidden">
              <X className="size-5" />
            </button>
          </div>
          <ol className={cn("grid gap-2", offset ? "grid-cols-8 gap-1.5" : "grid-cols-5")} data-testid="palette-cells">
            {filled.map((f) => (
              <li key={`filled-${f.n}`}>
                <button
                  type="button"
                  data-filled
                  onClick={() => setPeek(f)}
                  aria-pressed={peek?.n === f.n}
                  aria-label={`Question ${f.n}: sample answer, ${f.outcome === "unattempted" ? "left blank" : "answered"}`}
                  className={cn(
                    "grid aspect-square w-full place-items-center rounded-md border-2 font-heading text-small font-semibold opacity-75 focus-visible:outline-3 focus-visible:outline-ring",
                    f.outcome !== "unattempted" ? "border-bio bg-bio text-white" : "border-line bg-card",
                    peek?.n === f.n && "opacity-100 ring-2 ring-ink ring-offset-1 ring-offset-card",
                  )}
                >
                  {f.n}
                </button>
              </li>
            ))}
            {responses.map((x, i) => (
              <li key={questions[i].id}>
                <button
                  type="button"
                  onClick={() => go(i)}
                  aria-current={i === at ? "step" : undefined}
                  aria-label={`Question ${offset + i + 1}: ${x.choice !== null ? "answered" : "not answered"}${x.marked ? ", marked for review" : ""}`}
                  className={cn(
                    "relative grid aspect-square w-full place-items-center border-2 font-heading font-semibold focus-visible:outline-3 focus-visible:outline-ring",
                    offset ? "rounded-md text-small" : "rounded-lg text-body",
                    x.choice !== null ? "border-bio bg-bio text-white" : "border-line bg-card",
                    i === at && "ring-3 ring-ink ring-offset-2 ring-offset-card",
                  )}
                >
                  {offset + i + 1}
                  {x.marked && <span aria-hidden className="absolute -top-1.5 -right-1.5 size-3.5 rounded-full border-2 border-card bg-ink" />}
                </button>
              </li>
            ))}
          </ol>
          {offset > 0 && (
            <p className="rounded-xl bg-muted/70 px-3 py-2 text-small text-pretty" data-testid="filled-note" aria-live="polite">
              {peek
                ? `Question ${peek.n}: sample answer, filled in for the demo (${peek.chapter}).`
                : `Questions 1 to ${offset} are sample answers, filled in for the demo. Answer ${offset + 1} to ${count}.`}
            </p>
          )}
          <ul className="flex flex-col gap-1.5 text-small text-muted-foreground">
            <li className="flex items-center gap-2"><span aria-hidden className="size-3.5 rounded bg-bio" /> Answered ({answered})</li>
            <li className="flex items-center gap-2"><span aria-hidden className="size-3.5 rounded border-2 border-line" /> Not answered ({count - answered})</li>
            <li className="flex items-center gap-2"><span aria-hidden className="size-3.5 rounded-full bg-ink" /> Marked for review ({marked})</li>
          </ul>
          <Button variant="outline" data-testid="submit" onClick={() => setConfirm(true)} className="h-12 rounded-xl border-ink/40 text-body font-semibold text-ink">
            Submit test
          </Button>
        </aside>
      </div>

      {confirm && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-foreground/40 p-5">
          <div role="dialog" aria-modal aria-labelledby="confirm-h" style={{ animationDelay: "0ms" }} className="pop flex w-full max-w-md flex-col gap-5 rounded-[20px] bg-card p-6 shadow-lift">
            <h2 id="confirm-h" className="font-heading text-h1 leading-tight font-semibold">Submit the test?</h2>
            <dl data-testid="confirm-counts" className="grid grid-cols-3 gap-2 text-center">
              {[
                ["Answered", answered, "bg-bio-wash text-bio-deep"],
                ["Not answered", count - answered, "bg-muted text-foreground"],
                ["Marked", marked, "bg-ink-wash text-ink"],
              ].map(([name, n, c]) => (
                <div key={name} className={cn("flex flex-col-reverse rounded-xl px-2 py-3", c)}>
                  <dt className="text-small font-semibold">{name}</dt>
                  <dd className="font-heading text-h1 leading-none font-semibold">{n}</dd>
                </div>
              ))}
            </dl>
            <p className="text-body text-muted-foreground">You can&rsquo;t change your answers after this.</p>
            <div className="flex flex-wrap gap-2.5">
              <Button variant="outline" autoFocus onClick={() => setConfirm(false)} className="h-12 flex-1 rounded-xl text-body font-semibold">
                Back to the test
              </Button>
              <Button data-testid="confirm-submit" onClick={submit} className="h-12 flex-1 rounded-xl bg-ink text-body font-semibold text-white hover:bg-ink/90">
                Submit
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
