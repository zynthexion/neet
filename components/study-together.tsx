"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Clock } from "lucide-react";
import { SampleLabel } from "@/components/sample-label";
import { MIC_MESSAGES, TalkButton, TextBox } from "@/components/talk-or-type";
import { Button } from "@/components/ui/button";
import { usePushToTalk } from "@/components/use-push-to-talk";
import { listen } from "@/lib/hear";
import type { Question } from "@/lib/questions";
import { cn } from "@/lib/utils";

/*
 * A scripted preview of studying with a classmate, for the presenter link only. There is no
 * second student and nothing is sent: Anu is the invented sample student, and her answers are
 * written here. Only the presenter's own answer is real, checked by /api/match.
 */

export const DISCUSS_SECONDS = 120;
const ANU_THINKS_MS = 3000;
const GIVE_UP_MS = 6000;

export const pilot =
  "shrink-0 rounded-full border border-foreground/40 px-3 py-0.5 text-small font-semibold whitespace-nowrap text-muted-foreground";

/** Anu's question: a different one from the presenter's, the same every rehearsal. */
export function anuQuestion(questions: Question[], mine: Question) {
  return [...questions].reverse().find((q) => q.id !== mine.id) ?? mine;
}

/** Anu's scripted answer: always the first wrong option. */
export const anuPick = (q: Question) => (q.answer === 0 ? 1 : 0);

export function AnuAvatar({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-full bg-ink-wash font-heading text-body font-semibold text-ink",
        className,
      )}
    >
      A
    </span>
  );
}

/** In the header while Anu is "here". */
export function TogetherBadge() {
  return (
    <span data-testid="together" className="flex shrink-0 items-center gap-2 rounded-full border border-line bg-card py-0.5 pr-3 pl-0.5 text-small font-semibold">
      <AnuAvatar className="size-7 text-small" />
      <span className="max-md:hidden">Studying with Anu</span>
      <span className="text-muted-foreground max-lg:hidden">· Coming in pilot</span>
    </span>
  );
}

/** Beside the presenter's own question: Anu answers hers, as scripted. */
export function AnuCard({ question }: { question: Question }) {
  const [answered, setAnswered] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setAnswered(true), ANU_THINKS_MS);
    return () => clearTimeout(timer);
  }, []);
  return (
    <aside
      aria-label="Anu's question"
      data-testid="anu-card"
      className="flex shrink-0 flex-col gap-3 rounded-[20px] border border-line bg-card p-5 md:p-6 lg:w-[22rem]"
    >
      <div className="flex flex-wrap items-center gap-2">
        <AnuAvatar />
        <p className="mr-auto font-heading text-h2 font-semibold">Anu</p>
        <p className={pilot}>Coming in pilot</p>
      </div>
      <p className="text-body leading-snug font-semibold text-pretty">{question.question}</p>
      <p role="status" className="text-body">
        {answered ? (
          <>
            Anu chose: <span className="rounded-md bg-chem-wash px-1.5 font-semibold text-chem-deep">{question.options[anuPick(question)]}</span>
          </>
        ) : (
          <span className="text-muted-foreground">Anu is answering&hellip;</span>
        )}
      </p>
      <p className="text-small text-muted-foreground">Scripted for this preview. Anu is sample data.</p>
    </aside>
  );
}

type DiscussProps = { question: Question; onDone: (helped: boolean) => void };

/** The presenter explains Anu's question by voice or typing; the answer is checked for real. */
export function DiscussPanel({ question, onDone }: DiscussProps) {
  const [started] = useState(() => Date.now());
  const [left, setLeft] = useState(DISCUSS_SECONDS);
  const [text, setText] = useState("");
  const [heard, setHeard] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [helped, setHelped] = useState(false);
  const request = useRef<AbortController>(null);
  useEffect(() => () => request.current?.abort(), []);

  // From the clock, so it never drifts.
  useEffect(() => {
    if (helped) return;
    const timer = setInterval(() => {
      setLeft(Math.max(0, DISCUSS_SECONDS - Math.floor((Date.now() - started) / 1000)));
    }, 250);
    return () => clearInterval(timer);
  }, [started, helped]);

  const judge = useCallback(
    (option: number | null) => {
      if (option === question.answer) {
        setHelped(true);
        setMessage("");
      } else setMessage(option === null ? "That did not match an answer. Try again." : "Not quite. Try again.");
    },
    [question.answer],
  );

  const run = useCallback(async (work: (signal: AbortSignal) => Promise<void>) => {
    request.current?.abort();
    const signal = (request.current = new AbortController()).signal;
    setBusy(true);
    setMessage("");
    try {
      await work(signal);
    } catch {
      if (!signal.aborted) setMessage("That didn’t go through. Type it, or tap the answer.");
    } finally {
      if (!signal.aborted) setBusy(false);
    }
  }, []);

  const match = useCallback(
    async (said: string, signal: AbortSignal) => {
      const response = await fetch("/api/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: question.id, said }),
        signal: AbortSignal.any([signal, AbortSignal.timeout(GIVE_UP_MS)]),
      });
      if (!response.ok) throw new Error("Not matched");
      const reply = (await response.json()) as { option: number | null };
      if (!signal.aborted) judge(reply.option);
    },
    [question.id, judge],
  );

  const mic = usePushToTalk(
    useCallback(
      (recording: Blob) =>
        run(async (signal) => {
          const words = await listen(recording, signal);
          if (signal.aborted) return;
          setHeard(words);
          if (words) await match(words, signal);
          else setMessage("No words came through. Hold and speak again.");
        }),
      [run, match],
    ),
  );

  const note = MIC_MESSAGES[mic.status] ?? (busy ? "Checking…" : message);
  const wrong = question.options[anuPick(question)];
  return (
    <section
      aria-label="Discuss with Anu"
      data-testid="discuss"
      className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto rounded-[20px] border border-line bg-card p-5 shadow-lift md:gap-6 md:px-12 md:py-10"
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <AnuAvatar className="size-11 text-h2" />
        <h2 className="mr-auto font-heading text-h1 font-semibold md:text-[2.5rem]">Discuss with Anu</h2>
        <p className={pilot}>Coming in pilot</p>
        <SampleLabel />
      </div>
      <div className="flex flex-col gap-1">
        <p className="text-body leading-snug font-semibold text-pretty md:text-h2">{question.question}</p>
        <p className="text-body">
          Anu chose <span className="rounded-md bg-chem-wash px-1.5 font-semibold text-chem-deep">{wrong}</span>.
          {!helped && " Explain the right answer to Anu."}
        </p>
      </div>

      {helped ? (
        <div role="status" className="flex flex-col gap-4">
          <p className="flex items-center gap-3 font-heading text-h1 font-semibold text-bio-deep">
            <Check aria-hidden strokeWidth={3} className="size-8 rounded-full bg-bio p-1.5 text-white" />
            Anu got it: {question.options[question.answer]}
          </p>
          <Button onClick={() => onDone(true)} className="h-12 self-start rounded-xl bg-ink px-6 text-body font-semibold text-white hover:bg-ink/90 md:h-14 md:px-8">
            Carry on together
          </Button>
        </div>
      ) : (
        <>
          <p data-testid="timer" className={cn("flex items-center gap-2 text-body font-semibold tabular-nums", left === 0 ? "text-chem-deep" : "text-ink")}>
            <Clock aria-hidden className="size-5" />
            {left > 0 ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")} to explain` : "Time is up"}
          </p>
          <div role="status" className="text-small md:text-body">
            {heard && <p className="break-words text-muted-foreground">We heard: {heard}</p>}
            {note && <p className="font-medium">{note}</p>}
          </div>
          <div className="mt-auto flex flex-col gap-3">
            <div className="flex flex-wrap gap-3 lg:flex-nowrap">
              <TalkButton
                status={mic.status}
                level={mic.level}
                onHold={() => {
                  request.current?.abort();
                  setHeard("");
                  setMessage("");
                  setBusy(false);
                  void mic.press();
                }}
                onRelease={mic.release}
                className="max-md:gap-2 max-md:px-3"
              />
              <TextBox
                value={text}
                onChange={setText}
                onSubmit={() => {
                  const said = text.trim();
                  if (said && !busy) void run((signal) => match(said, signal));
                }}
                busy={busy}
                label="Type the answer for Anu"
                placeholder="Type the answer for Anu"
                action="Check"
                className="bg-background max-lg:order-last max-lg:basis-full"
              />
            </div>
            {/* Wi-Fi off cannot transcribe, so the answer can also be tapped. */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-small text-muted-foreground">No internet? Tap it:</span>
              {question.options.map((option, i) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => judge(i)}
                  className="cursor-pointer rounded-lg border border-line bg-background px-3 py-1.5 text-small font-semibold hover:border-ink/40 hover:bg-ink-wash focus-visible:outline-3 focus-visible:outline-ring md:text-body"
                >
                  {option}
                </button>
              ))}
            </div>
            {left === 0 && (
              <Button variant="secondary" onClick={() => onDone(false)} className="h-12 self-start rounded-xl px-6 text-body font-semibold md:h-14">
                Skip, Anu continues alone
              </Button>
            )}
          </div>
        </>
      )}
    </section>
  );
}
