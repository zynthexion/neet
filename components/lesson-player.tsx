"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Hand, Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  formatTime,
  loadResumePoint,
  positionAt,
  saveResumePoint,
  slideRanges,
  type PlayerSlide,
  type Timings,
} from "@/lib/lesson";
import { cn } from "@/lib/utils";

type Phase = "loading" | "paused" | "playing" | "hand" | "finished" | "error";

type Props = {
  lessonId: string;
  title: string;
  slides: PlayerSlide[];
  timings: Timings;
  audioSrc: string;
};

export function LessonPlayer({ lessonId, title, slides, timings, audioSrc }: Props) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const raiseRef = useRef<HTMLButtonElement>(null);
  const resumeRef = useRef<HTMLButtonElement>(null);
  const heldAt = useRef(0);

  const [phase, setPhase] = useState<Phase>("loading");
  // Seconds into the narration. The slide and subtitle both come from this.
  const [time, setTime] = useState(0);

  const ranges = useMemo(() => slideRanges(timings), [timings]);
  const { slide: slideIndex, line } = positionAt(timings, time);
  const slide = slides[slideIndex];
  const handRaised = phase === "hand";

  const save = useCallback(
    (at: number) => saveResumePoint(lessonId, timings, at),
    [lessonId, timings],
  );

  // Load: go back to the saved second, if there is one.
  useEffect(() => {
    const audio = audioRef.current!;
    const ready = () => {
      const saved = loadResumePoint(lessonId, timings);
      audio.currentTime = saved;
      setTime(saved);
      setPhase("paused");
    };
    const failed = () => setPhase("error");

    audio.addEventListener("loadedmetadata", ready);
    audio.addEventListener("error", failed);
    // Either event may have fired before React attached these listeners.
    if (audio.error) queueMicrotask(failed);
    else if (audio.readyState >= 1) queueMicrotask(ready);

    return () => {
      audio.removeEventListener("loadedmetadata", ready);
      audio.removeEventListener("error", failed);
    };
  }, [lessonId, timings]);

  // While playing, follow the audio clock and save at each slide change.
  useEffect(() => {
    if (phase !== "playing") return;
    const audio = audioRef.current!;
    let frame = 0;
    let lastSlide = -1;
    const tick = () => {
      const now = audio.currentTime;
      setTime(now);
      const current = positionAt(timings, now).slide;
      if (current !== lastSlide) {
        lastSlide = current;
        save(now);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    const leaving = () => save(audio.currentTime);
    window.addEventListener("pagehide", leaving);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pagehide", leaving);
      // Also covers leaving through an in-app link. At the end there is nothing to keep.
      save(audio.ended ? 0 : audio.currentTime);
    };
  }, [phase, save, timings]);

  // Keep keyboard focus on the control that matters after the layout changes.
  const wasRaised = useRef(false);
  useEffect(() => {
    if (handRaised) resumeRef.current?.focus({ preventScroll: true });
    else if (wasRaised.current) raiseRef.current?.focus({ preventScroll: true });
    wasRaised.current = handRaised;
  }, [handRaised]);

  function play() {
    audioRef.current!.play().catch((error: DOMException) => {
      // AbortError only means pause() came straight after play().
      if (error.name !== "AbortError") setPhase(audioRef.current?.error ? "error" : "paused");
    });
  }

  function raiseHand() {
    const audio = audioRef.current!;
    audio.pause();
    heldAt.current = audio.currentTime;
    setTime(heldAt.current);
    save(heldAt.current);
    setPhase("hand");
  }

  function resumeLesson() {
    audioRef.current!.currentTime = heldAt.current;
    play();
  }

  function jumpTo(seconds: number) {
    audioRef.current!.currentTime = seconds;
    setTime(seconds);
    save(seconds);
    if (phase === "finished") setPhase("paused");
  }

  function watchAgain() {
    jumpTo(0);
    play();
  }

  function retry() {
    setPhase("loading");
    audioRef.current!.load();
  }

  const playLabel =
    phase === "playing"
      ? "Pause"
      : phase === "finished"
        ? "Watch again"
        : time > 0
          ? `Resume from ${formatTime(time)}`
          : "Play lesson";
  const controlsOff = phase === "loading" || phase === "error";

  return (
    <main
      data-phase={phase}
      data-slide={slideIndex}
      className="mx-auto flex h-dvh max-w-[110rem] flex-col gap-3 overflow-hidden p-4 md:gap-5 md:p-8"
    >
      <audio
        ref={audioRef}
        src={audioSrc}
        preload="auto"
        onPlay={() => setPhase("playing")}
        // Headphone buttons can pause too, so follow the audio itself.
        onPause={() => setPhase((p) => (p === "playing" ? "paused" : p))}
        onEnded={() => setPhase("finished")}
      />

      <header className="flex items-center gap-3 text-base md:text-2xl">
        <Link
          href="/"
          aria-label="Home"
          className="-m-2 rounded-lg p-2 focus-visible:outline-3 focus-visible:outline-ring"
        >
          <ArrowLeft className="size-6 md:size-8" />
        </Link>
        <h1 className="truncate font-semibold">{title}</h1>
        {timings.voice === "placeholder" && (
          <span className="ml-auto shrink-0 text-sm text-muted-foreground md:text-xl">
            Placeholder voice
          </span>
        )}
      </header>

      {/* The slide. It shrinks to a strip while the hand is raised. */}
      <section
        aria-label={`Slide ${slideIndex + 1} of ${slides.length}`}
        className={cn(
          "relative min-h-20 basis-0 overflow-hidden rounded-3xl bg-card transition-[flex-grow] duration-500 ease-out motion-reduce:transition-none md:min-h-28",
          handRaised ? "grow-0" : "grow",
        )}
      >
        <div
          aria-hidden={handRaised}
          className={cn(
            "absolute inset-0 flex flex-col justify-between gap-6 overflow-hidden p-6 transition-opacity duration-200 motion-reduce:transition-none md:px-14 md:py-[5vh]",
            handRaised && "opacity-0",
          )}
        >
          <h2 className="max-w-[16ch] font-heading md:max-w-[24ch] text-[clamp(2.5rem,min(7vw,10.5vh),7.5rem)] leading-[0.98] max-md:[@media(max-height:700px)]:text-[2rem] font-bold text-balance">
            {slide.title}
          </h2>
          <ul className="flex flex-col gap-3 text-[clamp(1.375rem,min(2.9vw,4.4vh),3.25rem)] leading-tight font-medium md:gap-[1.3vh]">
            {slide.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </div>
        <div
          aria-hidden={!handRaised}
          className={cn(
            "absolute inset-x-0 top-0 flex h-20 items-center justify-between gap-4 px-6 transition-opacity duration-300 motion-reduce:transition-none md:h-28 md:px-14",
            !handRaised && "opacity-0",
          )}
        >
          <span className="truncate font-heading text-xl font-bold md:text-4xl">{slide.title}</span>
          <span className="shrink-0 text-lg font-semibold tabular-nums md:text-3xl">
            Paused at {formatTime(time)}
          </span>
        </div>
      </section>

      {/* The doubt area. Typing and voice arrive in build steps 2 and 3. */}
      <section
        aria-label="Your doubt"
        inert={!handRaised}
        className={cn(
          "flex min-h-0 basis-0 flex-col overflow-hidden transition-[flex-grow,opacity] duration-500 ease-out motion-reduce:transition-none",
          handRaised ? "grow" : "-mt-3 grow-0 opacity-0 md:-mt-5",
        )}
      >
        <div className="flex flex-1 flex-col justify-center gap-3 px-2 md:px-14">
          <h2 className="font-heading text-[clamp(2.25rem,5vw,5.5rem)] leading-none font-bold">
            What&rsquo;s your doubt?
          </h2>
          <p className="max-w-[34ch] text-xl text-muted-foreground md:text-3xl">
            Asking a doubt is not connected yet. Your place in the lesson is saved.
          </p>
        </div>
        <Button
          ref={resumeRef}
          onClick={resumeLesson}
          className="h-16 w-full rounded-2xl text-xl font-semibold md:h-20 md:text-3xl [&_svg:not([class*='size-'])]:size-6"
        >
          <Play fill="currentColor" />
          Resume lesson
        </Button>
      </section>

      {!handRaised && (
        <>
          <div className="flex min-h-[5.5rem] items-center md:min-h-24">
            {phase === "error" ? (
              <div role="alert" className="flex flex-wrap items-center gap-4 text-lg md:text-2xl">
                <p>The lesson audio did not load.</p>
                <Button onClick={retry} className="h-12 px-5 text-lg">
                  Try again
                </Button>
              </div>
            ) : (
              <p
                data-testid="subtitle"
                className="max-w-[62ch] text-[clamp(1.125rem,2.1vw,2.25rem)] leading-snug text-pretty"
              >
                {slide.subtitles[line]}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-3 md:flex-nowrap md:gap-x-8">
            <div className="flex w-full items-center gap-3 md:order-2 md:gap-5">
              <nav aria-label="Slides" className="flex flex-1 gap-1.5">
                {slides.map((s, i) => {
                  const { start, end } = ranges[i];
                  const filled = Math.min(1, Math.max(0, (time - start) / (end - start)));
                  return (
                    <button
                      key={s.id}
                      type="button"
                      disabled={controlsOff}
                      onClick={() => jumpTo(start)}
                      aria-label={`Go to slide ${i + 1}: ${s.title}`}
                      aria-current={i === slideIndex ? "step" : undefined}
                      style={{ flexGrow: end - start }}
                      className="group basis-0 cursor-pointer rounded py-4 focus-visible:outline-3 focus-visible:outline-ring"
                    >
                      <span className="block h-2 overflow-hidden rounded-full bg-[#C4BFD6] transition-[height] group-hover:h-3 md:h-3 md:group-hover:h-4">
                        <span
                          className="block h-full origin-left bg-primary"
                          style={{ transform: `scaleX(${filled})` }}
                        />
                      </span>
                    </button>
                  );
                })}
              </nav>
              <span className="w-[4ch] text-right text-lg font-semibold tabular-nums md:text-2xl">
                {formatTime(time)}
              </span>
            </div>

            <Button
              variant="ghost"
              disabled={controlsOff}
              onClick={
                phase === "playing"
                  ? () => audioRef.current!.pause()
                  : phase === "finished"
                    ? watchAgain
                    : play
              }
              className="h-16 rounded-2xl px-3 text-lg font-semibold md:order-1 md:h-20 md:px-5 md:text-2xl [&_svg:not([class*='size-'])]:size-7"
            >
              {phase === "playing" ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
              {playLabel}
            </Button>

            <Button
              ref={raiseRef}
              disabled={controlsOff}
              onClick={raiseHand}
              className="h-16 flex-1 rounded-2xl bg-hand px-6 text-xl font-bold text-foreground hover:bg-hand/85 md:order-3 md:h-20 md:flex-none md:px-10 md:text-3xl [&_svg:not([class*='size-'])]:size-7 md:[&_svg:not([class*='size-'])]:size-9"
            >
              <Hand strokeWidth={2.5} />
              Raise Hand
            </Button>
          </div>
        </>
      )}
    </main>
  );
}
