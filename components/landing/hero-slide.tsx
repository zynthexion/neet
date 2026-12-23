"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Volume2 } from "lucide-react";
import { MarkedPoints } from "@/components/slide-marks";
import { useInView, useReducedMotion } from "@/components/landing/use-in-view";
import type { Mark } from "@/lib/marks";
import { cn } from "@/lib/utils";

type Props = {
  title: string;
  points: string[];
  marks: Mark[];
  /** The slide's place in the lesson's narration, in seconds. */
  start: number;
  end: number;
  lines: { start: number; end: number; subtitle: string }[];
};

const HOLD_MS = 3000; // the finished slide stays a moment before it plays again

/**
 * A real slide from the Cell lesson. In view, it plays silently, the pen drawing in time with
 * the narration. "Play with sound" plays the saved narration itself.
 */
export function HeroSlide({ title, points, marks, start, end, lines }: Props) {
  const [ref, seen] = useInView<HTMLDivElement>(0.3);
  const reduced = useReducedMotion();
  const audio = useRef<HTMLAudioElement>(null);
  const [time, setTime] = useState(start);
  const [sound, setSound] = useState(false);

  // Silent run: a clock at the narration's own pace, then a pause, then again.
  useEffect(() => {
    if (!seen || reduced || sound) return;
    let frame = 0;
    let hold: ReturnType<typeof setTimeout>;
    const run = () => {
      const began = performance.now();
      const tick = () => {
        const t = start + (performance.now() - began) / 1000;
        setTime(Math.min(t, end));
        if (t < end) frame = requestAnimationFrame(tick);
        else hold = setTimeout(run, HOLD_MS);
      };
      frame = requestAnimationFrame(tick);
    };
    run();
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(hold);
    };
  }, [seen, reduced, sound, start, end]);

  // With sound: the clock is the audio itself.
  useEffect(() => {
    const a = audio.current;
    if (!sound || !a) return;
    let frame = 0;
    const tick = () => {
      setTime(a.currentTime);
      if (a.currentTime >= end) {
        a.pause();
        setSound(false);
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    a.currentTime = start;
    a.play()
      .then(() => (frame = requestAnimationFrame(tick)))
      .catch(() => setSound(false));
    return () => {
      cancelAnimationFrame(frame);
      a.pause();
    };
  }, [sound, start, end]);

  const shown = reduced && !sound ? end : time;
  const line = [...lines].reverse().find((l) => l.start <= shown + 0.01) ?? lines[0];
  const progress = (shown - start) / (end - start);

  return (
    <div ref={ref} className="flex flex-col gap-3" data-testid="hero-slide">
      <div className="hero-sheet relative flex flex-col gap-5 rounded-[24px] border border-line bg-white p-6 shadow-lift md:gap-7 md:p-9">
        <span aria-hidden className="tape left-8 -rotate-6" />
        <span aria-hidden className="tape left-1/2 rotate-3" />
        <div className="flex items-center justify-between gap-3">
          <p className="rounded-full bg-bio-wash px-3 py-0.5 text-small font-semibold text-bio-deep">Biology</p>
          <p className="text-small text-muted-foreground">Narrated in Manglish</p>
        </div>
        <h2 className="font-heading text-[1.75rem] leading-[1.05] font-semibold text-[rgb(31,26,58)] md:text-[2.25rem]">{title}</h2>
        <MarkedPoints points={points} marks={marks} time={shown} stacked />
        <div aria-hidden className="h-1.5 overflow-hidden rounded-full bg-bio-wash">
          <div className="h-full rounded-full bg-bio" style={{ width: `${Math.max(0, Math.min(1, progress)) * 100}%` }} />
        </div>
      </div>
      <p className="min-h-[3em] text-center text-body text-pretty md:text-h2" data-testid="hero-subtitle" aria-live="off">
        {line.subtitle}
      </p>
      <button
        type="button"
        onClick={() => setSound((s) => !s)}
        className={cn(
          "lift flex items-center gap-2 self-center rounded-full border border-ink/40 bg-card px-4 py-2 text-small font-semibold text-ink md:text-body",
          "focus-visible:outline-3 focus-visible:outline-ring",
        )}
      >
        {sound ? <Pause aria-hidden className="size-4" /> : <Volume2 aria-hidden className="size-4" />}
        {sound ? "Stop the sound" : "Play with sound"}
      </button>
      <audio ref={audio} src="/audio/cell/narration.wav" preload="none" />
    </div>
  );
}
