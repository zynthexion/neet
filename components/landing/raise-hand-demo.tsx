"use client";

import { useEffect, useState } from "react";
import { Hand, Play, Sparkles } from "lucide-react";
import { Smartboard } from "@/components/smartboard";
import { useInView, useReducedMotion } from "@/components/landing/use-in-view";
import { useVoice } from "@/components/use-voice";
import type { Board } from "@/lib/doubt";
import { formatTime } from "@/lib/lesson";
import { cn } from "@/lib/utils";

type Props = {
  slide: { title: string; points: string[]; start: number };
  /** A saved answer: what the student asked, the written Manglish, the board and its recording. */
  answer: { doubt: string; display: string; board: Board; src: string; seconds: number };
};

type Phase = "playing" | "asked" | "resumed";

/** A small lesson clock. Raise Hand stops it, the saved answer is spoken, and Resume carries on. */
export function RaiseHandDemo({ slide, answer }: Props) {
  const [ref, seen] = useInView<HTMLDivElement>();
  const reduced = useReducedMotion();
  const voice = useVoice();
  const [phase, setPhase] = useState<Phase>("playing");
  const [time, setTime] = useState(slide.start);
  const [held, setHeld] = useState<number | null>(null);

  // The lesson clock runs while the lesson plays. It is silent here: the voice is the answer's.
  useEffect(() => {
    if (!seen || reduced || phase === "asked") return;
    const timer = setInterval(() => setTime((t) => t + 0.1), 100);
    return () => clearInterval(timer);
  }, [seen, reduced, phase]);

  const raise = () => {
    setHeld(time);
    setPhase("asked");
    voice.play({ src: answer.src, seconds: answer.seconds }, { chime: true });
  };
  const resume = () => {
    voice.stop();
    if (held !== null) setTime(held);
    setPhase("resumed");
  };

  return (
    <div ref={ref} data-testid="hand-demo" data-phase={phase} className="flex flex-col gap-4">
      <div className="flex flex-col gap-4 rounded-[20px] border border-line bg-white p-5 shadow-lift md:p-6">
        <div className="flex items-center justify-between gap-3">
          <p className="font-heading text-h2 leading-tight font-semibold text-[rgb(31,26,58)]">{slide.title}</p>
          <p data-testid="clock" className="font-semibold text-bio-deep tabular-nums">
            {formatTime(time)}
          </p>
        </div>
        <ul className="flex flex-col gap-1.5 text-body md:text-h2">
          {slide.points.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
        <div className="flex flex-wrap items-center gap-3">
          {phase === "asked" ? (
            <button
              type="button"
              onClick={resume}
              className="lift flex h-12 items-center gap-2 rounded-xl bg-ink px-5 text-body font-semibold text-white focus-visible:outline-3 focus-visible:outline-ring"
            >
              <Play aria-hidden className="size-5" />
              Resume
            </button>
          ) : (
            <button
              type="button"
              onClick={raise}
              className="lift flex h-12 items-center gap-2 rounded-xl bg-hand px-6 text-body font-bold text-foreground focus-visible:outline-3 focus-visible:outline-ring md:h-14 md:text-h2"
            >
              <Hand aria-hidden className="size-6" />
              Raise Hand
            </button>
          )}
          <p aria-live="polite" className="text-small text-bio-deep md:text-body" data-testid="hand-status">
            {phase === "asked" && held !== null && `Paused at ${formatTime(held)}`}
            {phase === "resumed" && held !== null && `Carried on from ${formatTime(held)}`}
          </p>
        </div>
      </div>

      {phase === "asked" && (
        <div className="nudge-in flex flex-col gap-3">
          <p className="self-end rounded-2xl rounded-br-md bg-ink-wash px-4 py-2.5 text-body text-pretty">
            <span className="sr-only">You asked: </span>
            {answer.doubt}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <p className="flex items-center gap-1.5 rounded-full bg-ink-wash px-3 py-0.5 text-small font-semibold text-ink">
              <Sparkles aria-hidden className="size-4" />
              Doubt helper
            </p>
            <p className="rounded-full border border-foreground/40 px-3 py-0.5 text-small font-semibold text-muted-foreground">Saved answer</p>
            {voice.status === "stopped" || voice.status === "failed" ? (
              <button
                type="button"
                onClick={() => voice.play({ src: answer.src, seconds: answer.seconds })}
                className="text-small font-semibold text-ink underline underline-offset-4"
              >
                Play the answer
              </button>
            ) : null}
          </div>
          <p className={cn("text-body text-pretty md:text-h2")}>{answer.display}</p>
          <div className="flex flex-col">
            <Smartboard board={answer.board} saved voiceStatus={voice.status} voiceProgress={voice.progress} />
          </div>
        </div>
      )}
    </div>
  );
}
