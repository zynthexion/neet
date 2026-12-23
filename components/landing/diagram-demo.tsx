"use client";

import { useState } from "react";
import { Pause, Volume2 } from "lucide-react";
import { SlideDiagram } from "@/components/slide-diagram";
import { MarkedPoints } from "@/components/slide-marks";
import { useInView, useReducedMotion } from "@/components/landing/use-in-view";
import { PenaPen } from "@/components/landing/sketch";
import { useSlideClock } from "@/components/landing/use-slide-clock";
import type { PlayerSlide } from "@/lib/lesson";
import { cn } from "@/lib/utils";

export type DiagramSlide = Pick<PlayerSlide, "id" | "title" | "points" | "marks"> & {
  figure: NonNullable<PlayerSlide["figure"]>;
  /** A short name for the tab. */
  tab: string;
  start: number;
  end: number;
  lines: { start: number; subtitle: string }[];
};

/**
 * Real Cell lesson slides with our own diagrams. As the narration names a part, it lights up.
 * Plays silently once in view; "Play with sound" plays the saved narration.
 */
export function DiagramDemo({ slides }: { slides: DiagramSlide[] }) {
  const [ref, seen] = useInView<HTMLDivElement>(0.3);
  const [chosen, setChosen] = useState(0);
  const slide = slides[chosen];

  return (
    <div ref={ref} className="flex flex-col gap-3" data-testid="diagram-demo">
      <div role="group" aria-label="Choose a diagram" className="flex flex-wrap gap-1.5 md:gap-2">
        {slides.map((s, i) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={i === chosen}
            onClick={() => setChosen(i)}
            className={cn(
              "rounded-full border px-3 py-1 text-small font-semibold transition-colors",
              "focus-visible:outline-3 focus-visible:outline-ring motion-reduce:transition-none",
              i === chosen ? "border-bio-deep bg-bio-wash text-bio-deep" : "border-line bg-card text-muted-foreground hover:border-ink/40 hover:text-ink",
            )}
          >
            {s.tab}
          </button>
        ))}
      </div>
      {/* A new player for each slide, so its clock starts from the slide's first word. */}
      <Player key={slide.id} slide={slide} seen={seen} />
    </div>
  );
}

function Player({ slide, seen }: { slide: DiagramSlide; seen: boolean }) {
  const reduced = useReducedMotion();
  const [sound, setSound] = useState(false);
  const { start, end, lines } = slide;
  const { time, audio } = useSlideClock({ start, end, seen, reduced, sound, stop: () => setSound(false) });
  const talking = sound || (seen && !reduced && time < end);
  const line = [...lines].reverse().find((l) => l.start <= time + 0.01) ?? lines[0];
  const progress = Math.max(0, Math.min(1, (time - start) / (end - start)));

  return (
    <>
      <div className="relative flex flex-col gap-4 rounded-[24px] border border-line bg-white p-5 shadow-lift md:gap-5 md:p-8">
        <span aria-hidden className="tape right-10 rotate-6" />
        <div className="flex items-center justify-between gap-3">
          <p className="rounded-full bg-bio-wash px-3 py-0.5 text-small font-semibold text-bio-deep">Biology</p>
          <p className="flex items-center gap-1.5 text-small font-semibold text-ink">
            <PenaPen talking={talking} className="size-7" />
            Pena, in Manglish
          </p>
        </div>
        <h3 className="font-heading text-[1.5rem] leading-[1.05] font-semibold text-[rgb(31,26,58)] md:text-[2rem]" data-testid="diagram-title">
          {slide.title}
        </h3>
        <figure className="flex flex-col gap-1">
          <SlideDiagram figure={slide.figure} time={time} className="w-full" />
          <figcaption className="text-right text-small text-muted-foreground">Our own drawing</figcaption>
        </figure>
        <MarkedPoints points={slide.points} marks={slide.marks} time={time} stacked />
        <div aria-hidden className="h-1.5 overflow-hidden rounded-full bg-bio-wash">
          <div className="h-full rounded-full bg-bio" style={{ width: `${progress * 100}%` }} />
        </div>
      </div>
      <p className="min-h-[3em] text-center text-body text-pretty md:text-h2" aria-live="off">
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
    </>
  );
}
