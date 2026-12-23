"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Distress } from "@/components/distress";
import { HelperVoice } from "@/components/helper-voice";
import { Rough } from "@/components/slide-marks";
import { MIC_MESSAGES, TalkButton, TextBox } from "@/components/talk-or-type";
import { Button, buttonVariants } from "@/components/ui/button";
import { usePushToTalk } from "@/components/use-push-to-talk";
import { useVoice } from "@/components/use-voice";
import { listen } from "@/lib/hear";
import type { Skip } from "@/lib/lesson";
import type { Line } from "@/lib/line";
import type { Question } from "@/lib/questions";
import { cn } from "@/lib/utils";
import { HOME } from "@/lib/routes";

const bigButton = "h-12 rounded-xl px-6 text-body font-semibold md:h-14 md:px-8";

type Props = {
  question: Question;
  praise: Line;
  onAnswer: (right: boolean, how: Skip["how"]) => void;
  continueLabel: string;
  onContinue: () => void;
  /** Closes the question before it is answered. With this, it can also be answered by voice or typing. */
  onBack?: () => void;
};

/** One question from the bank. Every reply is written in advance, so it works offline. */
export function QuestionPanel({ question, praise, onAnswer, continueLabel, onContinue, onBack }: Props) {
  const [chosen, setChosen] = useState<number | null>(null);
  // Kept from the moment of the answer: the lesson's progress changes straight after.
  const [reply, setReply] = useState<Line | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const answerRef = useRef<HTMLSpanElement>(null);
  const continueRef = useRef<HTMLButtonElement>(null);
  const voice = useVoice();

  const [distress, setDistress] = useState(false);
  // Stays on screen, so a misheard word is easy to spot.
  const [heard, setHeard] = useState("");

  useEffect(() => headingRef.current?.focus({ preventScroll: true }), []);

  // On a small phone the reply pushes this button off the screen.
  useEffect(() => {
    if (reply) continueRef.current?.scrollIntoView({ block: "nearest" });
  }, [reply]);

  function choose(option: number, how: Skip["how"] = "tapped", said = "") {
    if (chosen !== null) return;
    if (how === "spoken") setHeard(said);
    const line = question.explain[option] ?? praise;
    setChosen(option);
    setReply(line);
    voice.play(line, { chime: true });
    onAnswer(option === question.answer, how);
  }

  if (distress) {
    return (
      <section aria-label="Help" className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto md:gap-8 md:px-12 md:py-8">
        <Distress />
        <Button variant="secondary" onClick={onBack} className={cn(bigButton, "mt-auto self-start")}>
          Back to the slide
        </Button>
      </section>
    );
  }

  return (
    <section
      aria-label="Quick question"
      data-testid="question"
      data-question={question.id}
      className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto rounded-[20px] border border-line bg-card p-5 shadow-lift md:gap-6 md:px-12 md:py-10"
    >
      <h2
        ref={headingRef}
        tabIndex={-1}
        className="max-w-[28ch] font-heading text-h1 font-semibold text-balance outline-none md:text-[2.5rem] md:leading-[1.08]"
      >
        {question.question}
      </h2>
      <ul className="grid gap-2.5 md:grid-cols-2 md:gap-3">
        {question.options.map((option, i) => {
          const isAnswer = i === question.answer;
          return (
            <li key={option}>
              <button
                type="button"
                onClick={() => choose(i)}
                aria-disabled={chosen !== null}
                aria-pressed={chosen === i}
                className={cn(
                  "flex min-h-14 w-full items-center rounded-xl border border-line bg-background px-5 py-3 text-left text-body leading-tight font-medium transition-colors focus-visible:outline-3 focus-visible:outline-ring md:min-h-18 md:px-6 md:text-h2",
                  chosen === null && "cursor-pointer hover:border-ink/40 hover:bg-ink-wash",
                  chosen !== null && isAnswer && "border-bio bg-bio-wash text-bio-deep",
                  chosen === i && !isAnswer && "border-chem/50 bg-chem-wash text-chem-deep",
                  chosen !== null && chosen !== i && !isAnswer && "text-muted-foreground",
                )}
              >
                <span className="relative inline-block">
                  <span ref={isAnswer ? answerRef : undefined}>{option}</span>
                  {/* The pen from the slides circles the right one. */}
                  {isAnswer && chosen !== null && <Rough target={answerRef} type="circle" animate />}
                </span>
                {chosen === i && <span className="sr-only">, your answer</span>}
                {chosen !== null && isAnswer && <span className="sr-only">, correct</span>}
              </button>
            </li>
          );
        })}
      </ul>
      {!reply && onBack && (
        <SayAnswer
          questionId={question.id}
          onMatch={choose}
          onDistress={() => setDistress(true)}
          onBack={onBack}
        />
      )}
      {reply && (
        <div aria-live="polite" className="mt-auto flex flex-col gap-4 md:flex-row md:items-end md:justify-between md:gap-10">
          <div className="flex flex-col gap-2 md:gap-3">
            {heard && <p className="text-small break-words text-muted-foreground md:text-body">We heard: {heard}</p>}
            <HelperVoice status={voice.status} onStop={voice.stop} onPlay={() => voice.play(reply)} />
            <p
              className={cn(
                "max-w-[56ch] text-body leading-snug font-medium text-pretty md:text-h2",
                chosen === question.answer && "text-bio-deep",
              )}
            >
              {reply.display}
            </p>
          </div>
          <Button
            ref={continueRef}
            onClick={() => {
              voice.stop();
              onContinue();
            }}
            className={cn(bigButton, "shrink-0 bg-ink text-white hover:bg-ink/90")}
          >
            {continueLabel}
          </Button>
        </div>
      )}
    </section>
  );
}

type SayProps = {
  questionId: string;
  onMatch: (option: number, how: Skip["how"], said: string) => void;
  onDistress: () => void;
  onBack: () => void;
};

const NO_MATCH = "That did not match one of the answers. Tap the one you mean.";
const GIVE_UP_MS = 6000; // a little longer than the server's own limit

/** Answering by voice or typing. Unclear words never count as an answer. */
function SayAnswer({ questionId, onMatch, onDistress, onBack }: SayProps) {
  const [text, setText] = useState("");
  const [heard, setHeard] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const request = useRef<AbortController>(null);
  // Leaving, or tapping an answer, drops whatever is still on its way.
  useEffect(() => () => request.current?.abort(), []);

  const begin = useCallback(() => {
    request.current?.abort();
    setHeard("");
    setMessage("");
    return (request.current = new AbortController()).signal;
  }, []);

  const match = useCallback(
    async (said: string, how: "typed" | "spoken", signal: AbortSignal) => {
      const response = await fetch("/api/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: questionId, said }),
        signal: AbortSignal.any([signal, AbortSignal.timeout(GIVE_UP_MS)]),
      });
      if (!response.ok) throw new Error("Not matched");
      const reply = (await response.json()) as { option: number | null; distress?: true };
      if (signal.aborted) return;
      if (reply.distress) onDistress();
      else if (reply.option === null) setMessage(NO_MATCH);
      else onMatch(reply.option, how, said);
    },
    [questionId, onMatch, onDistress],
  );

  const attempt = useCallback(
    async (run: (signal: AbortSignal) => Promise<void>, problem: string) => {
      const signal = begin();
      setBusy(true);
      try {
        await run(signal);
      } catch {
        if (!signal.aborted) setMessage(problem);
      } finally {
        if (!signal.aborted) setBusy(false);
      }
    },
    [begin],
  );

  const hear = useCallback(
    (recording: Blob) =>
      attempt(async (signal) => {
        const words = await listen(recording, signal);
        if (signal.aborted) return;
        setHeard(words);
        if (words) await match(words, "spoken", signal);
        else setMessage("No words came through. Hold and speak again.");
      }, "That didn\u2019t go through. Tap your answer instead."),
    [attempt, match],
  );
  const mic = usePushToTalk(hear);

  const note = MIC_MESSAGES[mic.status] ?? (busy && !heard ? "One moment\u2026" : message);
  return (
    <div className="mt-auto flex flex-col gap-3">
      <div role="status" className="text-small md:text-body">
        {heard && <p className="break-words text-muted-foreground">We heard: {heard}</p>}
        {note && <p className="font-medium">{note}</p>}
      </div>
      <div className="flex flex-wrap gap-3 lg:flex-nowrap lg:gap-5">
        <TalkButton
          status={mic.status}
          level={mic.level}
          onHold={() => {
            begin();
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
            if (said && !busy) void attempt((signal) => match(said, "typed", signal), NO_MATCH);
          }}
          busy={busy}
          label="Type your answer"
          placeholder="Type your answer"
          action="Answer"
          className="bg-background max-lg:order-last max-lg:basis-full"
        />
        <Button variant="secondary" onClick={onBack} className="h-14 flex-1 rounded-xl px-3 text-body font-semibold md:px-6 lg:flex-none">
          Back<span className="max-md:sr-only"> to the slide</span>
        </Button>
      </div>
    </div>
  );
}

type ResultProps = { topic: string; revise: boolean; onWatchAgain: () => void; withAnu?: boolean };

export function TopicResult({ topic, revise, onWatchAgain, withAnu }: ResultProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => headingRef.current?.focus({ preventScroll: true }), []);
  return (
    <section
      aria-label="Topic result"
      className="flex min-h-0 flex-1 flex-col justify-between gap-8 rounded-[20px] border border-line bg-card p-6 shadow-lift md:px-12 md:py-12"
    >
      <div className="flex flex-col gap-4">
        <h2
          ref={headingRef}
          tabIndex={-1}
          className={cn(
            "relative self-start font-heading text-[2.5rem] leading-none font-semibold outline-none md:text-slide",
            revise ? "text-chem-deep" : "text-bio-deep",
          )}
        >
          {/* The one celebration: a burst of subject colours, once. */}
          {!revise && (
            <span aria-hidden className="burst">
              {Array.from({ length: 14 }, (_, i) => (
                <span key={i} style={{ "--a": `${i * (360 / 14)}deg`, "--d": `${i % 2 ? 4.5 : 6}rem` } as React.CSSProperties} />
              ))}
            </span>
          )}
          {revise ? "Worth another look" : "Topic done"}
        </h2>
        <p className="max-w-[44ch] text-body leading-snug font-medium text-pretty md:text-h2">
          {revise
            ? `${topic} is marked “Revise”. You can come back to it any time.`
            : withAnu
              ? `You and Anu finished ${topic}.`
              : `You finished ${topic}.`}
        </p>
      </div>
      <div className="flex flex-col gap-3 md:flex-row">
        <Link href={HOME} className={cn(buttonVariants(), bigButton, "bg-ink text-white hover:bg-ink/90")}>
          Back to Home
        </Link>
        <Link href="/progress" className={cn(buttonVariants({ variant: "secondary" }), bigButton)}>
          My progress
        </Link>
        <Button variant="secondary" onClick={onWatchAgain} className={bigButton}>
          Watch again
        </Button>
      </div>
    </section>
  );
}
