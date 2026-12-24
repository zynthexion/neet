"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Hand, Pause, Play, RotateCcw } from "lucide-react";
import { DoubtPanel } from "@/components/doubt-panel";
import { QuestionPanel, TopicResult } from "@/components/question-panel";
import { InviteMock } from "@/components/invite-mock";
import { StudyGroup } from "@/components/study-group";
import { AnuCard, anuQuestion, DiscussPanel } from "@/components/study-together";
import { SlideDiagram } from "@/components/slide-diagram";
import { MarkedPoints } from "@/components/slide-marks";
import { AppMenu } from "@/components/app-menu";
import { TextSize } from "@/components/text-size";
import { Button } from "@/components/ui/button";
import {
  formatTime,
  isOpen,
  isPassed,
  loadProgress,
  loadResumePoint,
  NO_PROGRESS,
  positionAt,
  saveProgress,
  saveResumePoint,
  slideRanges,
  stopTime,
  type PlayerSlide,
  type Progress,
  type Skip,
  type Timings,
} from "@/lib/lesson";
import type { Line } from "@/lib/line";
import type { Question } from "@/lib/questions";
import { cn } from "@/lib/utils";
import { HOME } from "@/lib/routes";

type Phase = "loading" | "paused" | "playing" | "hand" | "check" | "discuss" | "skip" | "done" | "error";

type Props = {
  lessonId: string;
  title: string;
  slides: PlayerSlide[];
  timings: Timings;
  audioSrc: string;
  questions: Question[];
  /** "I know this": one for each slide. */
  skipQuestions: Question[];
  rehearsed: string[];
  praise: Line[];
  /** Opens every slide and saves no progress. */
  presenter: boolean;
};

export function LessonPlayer({
  lessonId,
  title,
  slides,
  timings,
  audioSrc,
  questions,
  skipQuestions,
  rehearsed,
  praise,
  presenter,
}: Props) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const raiseRef = useRef<HTMLButtonElement>(null);
  const heldAt = useRef(0);
  // The slide being played. Playback may not run past its end.
  const playing = useRef({ slide: 0, at: 0 });

  const lastTapped = useRef<Element>(null);

  const [phase, setPhase] = useState<Phase>("loading");
  // Seconds into the narration. The slide and subtitle both come from this.
  const [time, setTime] = useState(0);
  const [handCount, setHandCount] = useState(0);
  const [progress, setProgress] = useState<Progress>(NO_PROGRESS);
  const [question, setQuestion] = useState<Question | null>(null);
  // Scripted "Study together", presenter link only: Anu is sample data, nothing is sent.
  const [together, setTogether] = useState(false);
  const [anu, setAnu] = useState<{ question: Question; helped: boolean } | null>(null);

  const ranges = useMemo(() => slideRanges(timings), [timings]);
  const { slide: slideIndex, line } = positionAt(timings, time);
  const slide = slides[slideIndex];
  const handRaised = phase === "hand";

  // The presenter link saves nothing, so rehearsals never change what Home shows.
  const save = useCallback(
    (at: number) => {
      if (!presenter) saveResumePoint(lessonId, timings, at);
    },
    [lessonId, timings, presenter],
  );

  // Load: go back to the saved second, if there is one.
  useEffect(() => {
    const audio = audioRef.current!;
    const ready = () => {
      const saved = loadResumePoint(lessonId, timings);
      audio.currentTime = saved;
      setTime(saved);
      if (!presenter) setProgress(loadProgress(lessonId));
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
  }, [lessonId, timings, presenter]);

  // Nothing is saved before it has been loaded, or in presenter mode.
  useEffect(() => {
    if (!presenter && progress !== NO_PROGRESS) saveProgress(lessonId, progress);
  }, [lessonId, presenter, progress]);

  // While playing, follow the audio clock, and stop at the end of the slide.
  useEffect(() => {
    if (phase !== "playing") return;
    const audio = audioRef.current!;
    let frame = 0;
    playing.current = { slide: positionAt(timings, audio.currentTime).slide, at: audio.currentTime };
    save(audio.currentTime);
    const follow = () => {
      const now = audio.currentTime;
      const current = playing.current;
      // The presenter may move the audio anywhere.
      if (presenter && Math.abs(now - current.at) > 1) current.slide = positionAt(timings, now).slide;
      current.at = now;
      const stop = stopTime(ranges[current.slide]);
      if (now < stop) return setTime(now);

      audio.pause();
      audio.currentTime = stop;
      current.at = stop;
      setTime(stop);
      setProgress((p) =>
        p.heard.includes(current.slide) ? p : { ...p, heard: [...p.heard, current.slide] },
      );
    };
    const tick = () => {
      follow();
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    // Frames stop in a background tab. The audio and this event do not.
    audio.addEventListener("timeupdate", follow);
    const leaving = () => save(audio.currentTime);
    window.addEventListener("pagehide", leaving);
    return () => {
      cancelAnimationFrame(frame);
      audio.removeEventListener("timeupdate", follow);
      window.removeEventListener("pagehide", leaving);
      // Also covers leaving through an in-app link.
      save(audio.currentTime);
    };
  }, [phase, save, timings, ranges, presenter]);

  // Keep keyboard focus on the control that matters after the layout changes.
  const wasRaised = useRef(false);
  useEffect(() => {
    // The doubt panel takes focus itself when it opens.
    if (!handRaised && wasRaised.current) raiseRef.current?.focus({ preventScroll: true });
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
    setHandCount((n) => n + 1);
    setPhase("hand");
  }

  function resumeLesson() {
    audioRef.current!.currentTime = heldAt.current;
    if (slideEnded) setPhase("paused");
    else play();
  }

  function jumpTo(seconds: number) {
    audioRef.current!.currentTime = seconds;
    playing.current = { slide: positionAt(timings, seconds).slide, at: seconds };
    setTime(seconds);
    save(seconds);
  }

  function playSlide(index: number) {
    jumpTo(ranges[index].start);
    play();
  }

  function askQuestion() {
    const { asked, result } = progress.check;
    // One not asked yet, or else the one asked longest ago.
    const next = questions.find((q) => !asked.includes(q.id)) ?? questions.find((q) => q.id === asked[0])!;
    audioRef.current!.pause();
    setQuestion(next);
    if (together) setAnu({ question: anuQuestion(questions, next), helped: false });
    // Asking again after a result starts a new attempt.
    setProgress((p) => ({ ...p, check: { ...p.check, replay: null, wrong: result ? 0 : p.check.wrong } }));
    setPhase("check");
  }

  function recordAnswer({ id, slide: covers }: Question, right: boolean) {
    setProgress((p) => {
      const wrong = p.check.wrong + (right ? 0 : 1);
      const again = !right && wrong < 2;
      return {
        ...p,
        check: {
          asked: [...p.check.asked.filter((a) => a !== id), id],
          wrong,
          replay: again ? covers : null,
          result: again ? null : right ? "done" : "revise",
        },
      };
    });
  }

  /** "I know this": one question, to open the next slide without hearing this one. */
  function knowThis() {
    const audio = audioRef.current!;
    audio.pause();
    heldAt.current = audio.currentTime;
    setTime(heldAt.current);
    save(heldAt.current);
    setQuestion(skipQuestions[slideIndex]);
    setPhase("skip");
  }

  function recordSkip(right: boolean, how: Skip["how"]) {
    setProgress((p) => ({
      ...p,
      known: right ? [...p.known, slideIndex] : p.known,
      skips: [...p.skips, { slide: slideIndex, right, how }],
    }));
  }

  function afterSkip() {
    setQuestion(null);
    if (!progress.known.includes(slideIndex)) {
      audioRef.current!.currentTime = heldAt.current;
      play();
    } else if (isLast) askQuestion();
    else playSlide(slideIndex + 1);
  }

  function afterAnswer() {
    const { replay } = progress.check;
    setQuestion(null);
    if (replay !== null) return playSlide(replay);
    jumpTo(0); // next time, the lesson starts from the beginning
    setPhase("done");
  }

  function retry() {
    setPhase("loading");
    audioRef.current!.load();
  }

  const slideEnded = time >= stopTime(ranges[slideIndex]) - 0.01;
  const playLabel =
    phase === "playing"
      ? "Pause"
      : slideEnded
        ? "Play again"
        : time > 0
          ? `Resume from ${formatTime(time)}`
          : "Play lesson";
  const controlsOff = phase === "loading" || phase === "error";
  const canOpen = (index: number) => presenter || isOpen(progress, index);

  // After a wrong answer, the slide that covers it is heard before the next question.
  const replaying = progress.check.replay === slideIndex;
  const isLast = slideIndex === slides.length - 1;
  const nextLabel = replaying ? "Next question" : isLast ? "Question" : "Next";
  const nextReady = replaying
    ? slideEnded
    : isLast
      ? presenter || isPassed(progress, slideIndex)
      : canOpen(slideIndex + 1);

  const triedSkip = progress.skips.some((s) => s.slide === slideIndex);
  const canSkip = !nextReady && !replaying && !triedSkip;

  /** "I know this", said or typed after Raise Hand. Returns why not, if it cannot be skipped. */
  function knowThisByHand() {
    if (nextReady) return "This slide is already open. Resume the lesson, then tap Next.";
    if (!canSkip) return "This one needs a listen first. Next opens when the slide ends.";
    setQuestion(skipQuestions[slideIndex]);
    setPhase("skip");
    return null;
  }

  function goNext() {
    if (replaying || isLast) askQuestion();
    else playSlide(slideIndex + 1);
  }

  /** When a tap changes the screen, the second half of a double tap must not hit whatever is there now. */
  function dropStrayTap(event: React.MouseEvent) {
    const tapped = (event.target as Element).closest("button, a");
    if (event.detail > 1 && tapped !== lastTapped.current) {
      event.preventDefault();
      event.stopPropagation();
    }
    lastTapped.current = tapped;
  }

  return (
    <main
      onClickCapture={dropStrayTap}
      data-phase={phase}
      data-slide={slideIndex}
      className="mx-auto flex h-dvh max-w-[110rem] flex-col gap-3 overflow-hidden p-4 md:gap-4 md:px-8 md:py-5"
    >
      <audio
        ref={audioRef}
        src={audioSrc}
        preload="auto"
        onPlay={() => setPhase("playing")}
        // Headphone buttons can pause too, so follow the audio itself.
        onPause={() => setPhase((p) => (p === "playing" ? "paused" : p))}
      />

      <header className="flex min-h-9 items-center gap-3 text-body">
        <Link
          href={HOME}
          aria-label="Home"
          className="-m-2 rounded-lg p-2 focus-visible:outline-3 focus-visible:outline-ring"
        >
          <ArrowLeft className="size-5" />
        </Link>
        <h1 className="truncate font-semibold">{title}</h1>
        <span className="shrink-0 rounded-full bg-bio-wash px-3 py-0.5 text-small font-semibold text-bio-deep max-sm:hidden">
          Biology
        </span>
        {(presenter || timings.voice === "placeholder") && (
          <span className="ml-auto shrink-0 rounded-full border border-foreground/40 px-3 py-0.5 text-small font-semibold text-muted-foreground">
            {presenter ? "Presenter" : "Placeholder voice"}
          </span>
        )}
        {/* A preview for investors, not a feature: on the presenter link only. */}
        {presenter &&
          (together ? (
            <StudyGroup onOpen={() => audioRef.current?.pause()} />
          ) : (
            <InviteMock onOpen={() => audioRef.current!.pause()} onJoin={() => setTogether(true)} />
          ))}
        <TextSize
          className={cn("max-md:hidden", !(presenter || timings.voice === "placeholder") && "ml-auto")}
        />
        {/* Opening the menu pauses the narration, like any other pause: the position is kept. */}
        <AppMenu
          compact
          onOpen={() => audioRef.current?.pause()}
          className={cn(!(presenter || timings.voice === "placeholder") && "max-md:ml-auto")}
        />
      </header>

      {phase === "discuss" && anu ? (
        <DiscussPanel
          question={anu.question}
          onDone={(helped) => {
            setAnu({ ...anu, helped });
            afterAnswer();
          }}
        />
      ) : phase === "check" && question ? (
        <div className={cn("flex min-h-0 flex-1 gap-4 max-lg:flex-col", !anu && "contents")}>
        <QuestionPanel
          key={question.id}
          question={question}
          // A different one each time, without being random.
          praise={praise[progress.check.asked.length % praise.length]}
          onAnswer={(right) => recordAnswer(question, right)}
          continueLabel={
            progress.check.replay !== null
              ? "Watch that part again"
              : progress.check.result === "revise"
                ? "Move on"
                : "Finish"
          }
          onContinue={anu && !anu.helped ? () => setPhase("discuss") : afterAnswer}
        />
        {anu && <AnuCard question={anu.question} />}
        </div>
      ) : phase === "skip" && question ? (
        <QuestionPanel
          key={question.id}
          question={question}
          praise={praise[slideIndex % praise.length]}
          onAnswer={recordSkip}
          continueLabel={!progress.known.includes(slideIndex) ? "Keep watching" : isLast ? "Question" : "Next slide"}
          onContinue={afterSkip}
          onBack={() => {
            setQuestion(null);
            setPhase("paused");
          }}
        />
      ) : phase === "done" ? (
        <TopicResult
          topic={title}
          withAnu={!!anu?.helped}
          revise={progress.check.result === "revise"}
          onWatchAgain={() => playSlide(0)}
        />
      ) : (
        <>
      {/* The slide. It shrinks to a strip while the hand is raised. */}
      <section
        aria-label={`Slide ${slideIndex + 1} of ${slides.length}`}
        className={cn(
          "relative min-h-20 basis-0 overflow-hidden rounded-[20px] border border-line bg-card shadow-lift transition-[flex-grow] duration-500 ease-out motion-reduce:transition-none md:min-h-[10.4vh]",
          handRaised ? "grow-0" : "grow",
        )}
      >
        <div
          aria-hidden={handRaised}
          className={cn(
            "absolute inset-0 flex flex-col justify-between gap-6 overflow-hidden p-6 transition-opacity max-md:[@media(max-height:700px)]:gap-2 max-md:[@media(max-height:700px)]:p-5 duration-200 motion-reduce:transition-none md:px-14 md:py-[min(3rem,5vh)]",
            // With a diagram: words on the left, the diagram filling the rest.
            slide.figure && "max-md:gap-4 md:flex-row md:gap-10 md:pr-8",
            handRaised && "opacity-0",
          )}
        >
          <div
            className={cn(
              "contents",
              slide.figure && "md:flex md:max-w-[36vw] md:shrink-0 md:flex-col md:justify-between md:gap-4",
            )}
          >
            <h2
              className={cn(
                "max-w-[16ch] font-heading text-[2.5rem] leading-none font-semibold text-balance max-md:[@media(max-height:700px)]:max-w-none max-md:[@media(max-height:700px)]:text-[1.75rem] md:max-w-[22ch] md:text-[min(var(--text-slide),9vh)]",
                slide.figure && "max-md:text-[2rem] md:max-w-none md:text-[min(2.5rem,7vh)]",
              )}
            >
              {slide.title}
            </h2>
            <div className={cn(slide.figure && "max-md:order-last")}>
              <MarkedPoints key={slide.id} points={slide.points} marks={slide.marks} time={time} stacked={!!slide.figure} />
            </div>
          </div>
          {slide.figure && (
            <SlideDiagram
              key={slide.id}
              figure={slide.figure}
              time={time}
              className="min-h-0 min-w-0 flex-1 max-md:[@media(max-height:700px)]:hidden"
            />
          )}
        </div>
        <div
          aria-hidden={!handRaised}
          className={cn(
            "absolute inset-x-0 top-0 flex h-20 items-center justify-between gap-4 px-6 transition-opacity duration-300 motion-reduce:transition-none md:h-[10.4vh] md:px-14",
            !handRaised && "opacity-0",
          )}
        >
          <span className="truncate font-heading text-h2 font-semibold md:text-h1">{slide.title}</span>
          <span className="shrink-0 text-body font-semibold text-bio-deep tabular-nums md:text-h2">
            Paused at {formatTime(time)}
          </span>
        </div>
      </section>

      {/* The doubt area grows as the slide shrinks. */}
      <section
        aria-label="Your doubt"
        inert={!handRaised}
        className={cn(
          "flex min-h-0 basis-0 flex-col gap-3 overflow-hidden transition-[flex-grow,opacity] duration-500 ease-out motion-reduce:transition-none md:gap-5",
          handRaised ? "grow" : "-mt-3 grow-0 opacity-0 md:-mt-5",
        )}
      >
        {/* A new key each time the hand goes up starts with a clean panel. */}
        <DoubtPanel
          key={handCount}
          open={handRaised}
          slideIndex={slideIndex}
          rehearsed={rehearsed}
          onKnowThis={knowThisByHand}
          onExit={resumeLesson}
          exitLabel={
            <>
              <Play fill="currentColor" />
              Resume lesson
            </>
          }
        />
      </section>

      {!handRaised && (
        <>
          <div className="flex min-h-[4.5rem] items-center md:px-2">
            {phase === "error" ? (
              <div role="alert" className="flex flex-wrap items-center gap-4 text-body md:text-h2">
                <p>The lesson audio did not load.</p>
                <Button onClick={retry} className="h-12 rounded-xl px-5 text-body">
                  Try again
                </Button>
              </div>
            ) : (
              <p
                data-testid="subtitle"
                className="max-w-[62ch] text-[1.125rem] leading-snug text-pretty md:text-h2"
              >
                {slide.subtitles[line]}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-2 rounded-[20px] border border-line bg-card p-2 md:flex-nowrap md:gap-x-4 md:p-2.5">
            <div className="flex w-full items-center gap-3 px-2 md:order-2 md:gap-4 md:px-0">
              <nav aria-label="Slides" className="flex flex-1 gap-1.5">
                {slides.map((s, i) => {
                  const { start, end } = ranges[i];
                  const filled = Math.min(1, Math.max(0, (time - start) / (end - start)));
                  const open = canOpen(i);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      disabled={controlsOff || !open}
                      onClick={() => jumpTo(start)}
                      aria-label={open ? `Go to slide ${i + 1}: ${s.title}` : `Slide ${i + 1}, locked`}
                      aria-current={i === slideIndex ? "step" : undefined}
                      style={{ flexGrow: end - start }}
                      className="group basis-0 cursor-pointer rounded py-4 focus-visible:outline-3 focus-visible:outline-ring disabled:cursor-not-allowed"
                    >
                      <span
                        className={cn(
                          "block h-1.5 overflow-hidden rounded-full transition-[height] md:h-2",
                          // A locked slide is only an outline.
                          open
                            ? "bg-bio-wash group-hover:h-2.5 md:group-hover:h-3"
                            : "border border-bio/40",
                        )}
                      >
                        <span
                          className="block h-full origin-left bg-bio"
                          style={{ transform: `scaleX(${filled})` }}
                        />
                      </span>
                    </button>
                  );
                })}
              </nav>
              <span className="w-[4ch] text-right text-body font-semibold text-bio-deep tabular-nums">
                {formatTime(time)}
              </span>
            </div>

            <Button
              variant="ghost"
              disabled={controlsOff}
              onClick={
                phase === "playing"
                  ? () => audioRef.current!.pause()
                  : slideEnded
                    ? () => playSlide(slideIndex)
                    : play
              }
              className="h-12 rounded-xl px-1.5 pr-3 text-body font-semibold md:order-1 md:h-14 md:px-2 md:pr-4 [&_svg:not([class*='size-'])]:size-5"
            >
              <span aria-hidden className="grid size-9 place-items-center rounded-lg bg-ink-wash text-ink md:size-10">
                {phase === "playing" ? (
                  <Pause fill="currentColor" />
                ) : slideEnded ? (
                  <RotateCcw />
                ) : (
                  <Play fill="currentColor" />
                )}
              </span>
              {playLabel}
            </Button>

            {/* One place for moving on: "I know this" until the slide has been heard, then Next. */}
            <Button
              variant={canSkip ? "secondary" : "default"}
              disabled={controlsOff || (!nextReady && !canSkip)}
              // Same button, but after a double tap on Next it already says "I know this".
              onClick={(e) => e.detail < 2 && (canSkip ? knowThis() : goNext())}
              className={cn(
                "ml-auto h-12 rounded-xl px-4 text-body font-semibold md:order-3 md:ml-0 md:h-14 md:px-5 [&_svg:not([class*='size-'])]:size-5",
                canSkip ? "bg-ink-wash text-ink hover:bg-ink-wash/70" : "bg-ink text-white hover:bg-ink/90",
              )}
            >
              {canSkip ? "I know this" : nextLabel}
              {!canSkip && <ArrowRight className="max-md:hidden" />}
            </Button>

            <Button
              ref={raiseRef}
              disabled={controlsOff}
              onClick={raiseHand}
              className="h-12 flex-1 rounded-xl bg-hand px-5 text-body font-bold text-foreground hover:bg-hand/85 md:order-4 md:h-14 md:flex-none md:px-8 md:text-h2 [&_svg:not([class*='size-'])]:size-6"
            >
              <Hand strokeWidth={2.5} />
              Raise Hand
            </Button>
          </div>
        </>
      )}
        </>
      )}
    </main>
  );
}
