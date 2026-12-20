"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { HelperVoice } from "@/components/helper-voice";
import { Rough } from "@/components/slide-marks";
import { Button, buttonVariants } from "@/components/ui/button";
import { useVoice } from "@/components/use-voice";
import type { Line } from "@/lib/line";
import type { Question } from "@/lib/questions";
import { cn } from "@/lib/utils";

const bigButton = "h-16 rounded-2xl px-8 text-xl font-semibold md:h-20 md:px-10 md:text-3xl";

type Props = {
  question: Question;
  praise: Line;
  onAnswer: (right: boolean) => void;
  continueLabel: string;
  onContinue: () => void;
  /** Closes the question before it is answered. */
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

  useEffect(() => headingRef.current?.focus({ preventScroll: true }), []);

  // On a small phone the reply pushes this button off the screen.
  useEffect(() => {
    if (reply) continueRef.current?.scrollIntoView({ block: "nearest" });
  }, [reply]);

  function choose(option: number) {
    if (chosen !== null) return;
    const line = question.explain[option] ?? praise;
    setChosen(option);
    setReply(line);
    voice.play(line, { chime: true });
    onAnswer(option === question.answer);
  }

  return (
    <section
      aria-label="Quick question"
      data-testid="question"
      data-question={question.id}
      className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto rounded-3xl bg-card p-5 md:gap-[3vh] md:px-14 md:py-[4vh]"
    >
      <h2
        ref={headingRef}
        tabIndex={-1}
        className="max-w-[26ch] font-heading text-[clamp(1.75rem,min(4.6vw,7.5vh),5rem)] leading-[1.05] font-bold text-balance outline-none"
      >
        {question.question}
      </h2>
      <ul className="grid gap-2.5 md:grid-cols-2 md:gap-4">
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
                  "flex min-h-14 w-full items-center rounded-2xl bg-background px-5 py-2.5 text-left text-[clamp(1.125rem,min(2.2vw,3.8vh),2.25rem)] leading-tight font-medium focus-visible:outline-3 focus-visible:outline-ring md:min-h-[10vh] md:px-8",
                  chosen === null && "cursor-pointer hover:bg-secondary",
                  chosen === i && "bg-secondary",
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
        <Button variant="secondary" onClick={onBack} className={cn(bigButton, "mt-auto self-start")}>
          Back to the slide
        </Button>
      )}
      {reply && (
        <div aria-live="polite" className="mt-auto flex flex-col gap-4 md:flex-row md:items-end md:justify-between md:gap-10">
          <div className="flex flex-col gap-2 md:gap-[1.5vh]">
            <HelperVoice status={voice.status} onStop={voice.stop} onPlay={() => voice.play(reply)} />
            <p className="max-w-[52ch] text-[clamp(1.125rem,min(2vw,3.2vh),2.125rem)] leading-snug font-medium text-pretty">
              {reply.display}
            </p>
          </div>
          <Button
            ref={continueRef}
            onClick={() => {
              voice.stop();
              onContinue();
            }}
            className={cn(bigButton, "shrink-0")}
          >
            {continueLabel}
          </Button>
        </div>
      )}
    </section>
  );
}

type ResultProps = { topic: string; revise: boolean; onWatchAgain: () => void };

export function TopicResult({ topic, revise, onWatchAgain }: ResultProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => headingRef.current?.focus({ preventScroll: true }), []);
  return (
    <section
      aria-label="Topic result"
      className="flex min-h-0 flex-1 flex-col justify-between gap-8 rounded-3xl bg-card p-6 md:px-14 md:py-[5vh]"
    >
      <div className="flex flex-col gap-4 md:gap-[3vh]">
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="font-heading text-[clamp(2.5rem,min(7vw,10.5vh),7.5rem)] leading-[0.98] font-bold outline-none"
        >
          {revise ? "Worth another look" : "Topic done"}
        </h2>
        <p className="max-w-[40ch] text-[clamp(1.25rem,min(2.6vw,4vh),2.75rem)] leading-snug font-medium text-pretty">
          {revise
            ? `${topic} is marked “Revise”. You can come back to it any time.`
            : `You finished ${topic}.`}
        </p>
      </div>
      <div className="flex flex-col gap-3 md:flex-row md:gap-5">
        <Link href="/" className={cn(buttonVariants(), bigButton)}>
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
