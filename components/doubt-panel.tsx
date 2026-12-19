"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { RotateCcw, Square } from "lucide-react";
import { Smartboard } from "@/components/smartboard";
import { Button } from "@/components/ui/button";
import { useVoice } from "@/components/use-voice";
import { MAX_DOUBT_LENGTH, type DoubtReply } from "@/lib/doubt";
import { cn } from "@/lib/utils";

// A little longer than the server's own limit, in case the server never replies.
const GIVE_UP_MS = 9000;

type State =
  | { step: "empty" }
  | { step: "waiting"; question: string }
  | { step: "failed"; question: string }
  | { step: "replied"; question: string; reply: DoubtReply };

type Props = {
  /** False while the lesson is on screen. */
  open: boolean;
  /** The paused slide, or null when the doubt is not about a lesson. */
  slideIndex: number | null;
  /** The way out: back to the lesson, or Home. */
  exitLabel: ReactNode;
  onExit: () => void;
};

export function DoubtPanel({ open, slideIndex, exitLabel, onExit }: Props) {
  const [text, setText] = useState("");
  const [state, setState] = useState<State>({ step: "empty" });
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const request = useRef<AbortController>(null);
  const { status: voiceStatus, play: playVoice, stop: stopVoice, progress } = useVoice();

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus({ preventScroll: true });
    // Going back to the lesson cancels a waiting doubt and silences the answer.
    return () => {
      request.current?.abort();
      stopVoice();
    };
  }, [open, stopVoice]);

  async function ask() {
    const question = text.trim();
    if (!question || state.step === "waiting") return;

    stopVoice();
    const controller = new AbortController();
    request.current = controller;
    setState({ step: "waiting", question });
    scrollRef.current?.scrollTo(0, 0);
    try {
      const response = await fetch("/api/doubt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, slide: slideIndex }),
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(GIVE_UP_MS)]),
      });
      if (!response.ok) throw new Error("No answer");
      const reply = (await response.json()) as DoubtReply;
      if (controller.signal.aborted) return;
      setState({ step: "replied", question, reply });
      setText("");
      if (reply.kind !== "distress") playVoice(reply.voice);
    } catch {
      // The typed doubt stays in the box, ready to send again.
      if (!controller.signal.aborted) setState({ step: "failed", question });
    }
    inputRef.current?.focus({ preventScroll: true });
  }

  const voice = state.step === "replied" && state.reply.kind !== "distress" ? state.reply.voice : null;
  const board = state.step === "replied" && state.reply.kind === "answer" ? state.reply.board : null;

  return (
    <>
      <div
        ref={scrollRef}
        data-testid="doubt-scroll"
        aria-live="polite"
        className={cn(
          "grid min-h-0 flex-1 content-start gap-5 overflow-y-auto rounded-3xl md:gap-10",
          board && "lg:grid-cols-2 lg:content-stretch",
          state.step === "empty" && "content-center",
        )}
      >
        {state.step === "empty" ? (
          <h2 className="px-2 font-heading text-[clamp(2.25rem,5vw,5.5rem)] leading-none font-bold md:px-14">
            What&rsquo;s your doubt?
          </h2>
        ) : (
          <div className="flex flex-col gap-4 px-2 pt-2 md:gap-[3vh] md:px-14 md:pt-4 lg:pr-0">
            <p className="text-lg text-pretty break-words text-muted-foreground md:text-2xl">
              <span className="sr-only">You asked: </span>
              {state.question}
            </p>
            {state.step === "waiting" && (
              <p className="text-[clamp(1.25rem,2.1vw,2.25rem)] font-medium">
                Looking through the lesson&hellip;
              </p>
            )}
            {state.step === "failed" && (
              <p role="alert" className="text-[clamp(1.25rem,2.1vw,2.25rem)] font-medium">
                That didn&rsquo;t go through. Please try again.
              </p>
            )}
            {state.step === "replied" && <Reply reply={state.reply} />}
            {voice && (
              <div className="flex min-h-12 items-center gap-3 text-base md:text-xl">
                {voiceStatus === "failed" && <p>The voice didn&rsquo;t load.</p>}
                {voiceStatus === "speaking" ? (
                  <Button variant="secondary" onClick={stopVoice} className={voiceButton}>
                    <Square fill="currentColor" />
                    Stop
                  </Button>
                ) : (
                  voiceStatus !== "preparing" && (
                    <Button
                      variant="secondary"
                      onClick={() => playVoice(voice)}
                      className={voiceButton}
                    >
                      <RotateCcw />
                      {voiceStatus === "failed" ? "Try the voice again" : "Play again"}
                    </Button>
                  )
                )}
              </div>
            )}
          </div>
        )}
        {board && (
          <Smartboard board={board} voiceStatus={voiceStatus} voiceProgress={progress} />
        )}
      </div>

      <div className="flex shrink-0 flex-col gap-3 md:flex-row md:gap-5">
        <form
          className="flex flex-1 gap-2 rounded-2xl bg-card p-2 focus-within:outline-3 focus-within:-outline-offset-3 focus-within:outline-ring"
          onSubmit={(e) => {
            e.preventDefault();
            ask();
          }}
        >
          <textarea
            ref={inputRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              // isComposing: Enter can also confirm a word on a Malayalam keyboard.
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                ask();
              }
            }}
            rows={1}
            maxLength={MAX_DOUBT_LENGTH}
            aria-label="Type your doubt"
            placeholder={state.step === "replied" ? "Another doubt?" : "Type your doubt"}
            className="field-sizing-content max-h-28 min-h-12 flex-1 resize-none bg-transparent px-3 py-2.5 text-xl leading-snug outline-none placeholder:text-muted-foreground md:min-h-16 md:px-5 md:py-4 md:text-2xl"
          />
          <Button
            type="submit"
            variant="secondary"
            disabled={!text.trim() || state.step === "waiting"}
            className="h-12 self-end rounded-xl px-5 text-lg font-semibold md:h-16 md:px-8 md:text-2xl"
          >
            Ask
          </Button>
        </form>
        <Button
          onClick={onExit}
          className="h-16 rounded-2xl text-xl font-semibold md:h-20 md:px-10 md:text-3xl [&_svg:not([class*='size-'])]:size-6"
        >
          {exitLabel}
        </Button>
      </div>
    </>
  );
}

const voiceButton = "h-12 rounded-xl px-5 text-lg font-semibold md:text-xl";
const replyText = "max-w-[46ch] text-[clamp(1.25rem,min(2.1vw,3.3vh),2.25rem)] leading-snug font-medium text-pretty";

function Reply({ reply }: { reply: DoubtReply }) {
  switch (reply.kind) {
    case "answer":
      return (
        <>
          <p className={replyText}>{reply.display}</p>
          <p className="text-base text-muted-foreground md:text-xl">
            From the lesson slide &ldquo;{reply.source}&rdquo;
          </p>
        </>
      );
    case "declined":
      return <p className={replyText}>{reply.display}</p>;
    case "unsure":
      return (
        <>
          <p className={replyText}>
            {reply.display}
          </p>
          <p className="text-base text-muted-foreground md:text-xl">Not sure, so a subject teacher should answer. Demo: nothing is sent.</p>
        </>
      );
    case "distress":
      // Fixed words, never written by the model.
      return (
        <>
          <p className={replyText}>
            Ningal ippol valare budhimuttiyulla oru samayathiloode aanu kadannu pokunnathennu
            manassilakunnu. Ningal ottaykkalla. Ippol thanne ningalude mentor-odo vishwasamulla oru
            muthirnna aalodo samsarikkoo.
          </p>
          <ul className="flex flex-col gap-2 text-[clamp(1.25rem,2.1vw,2.25rem)]">
            <li>
              Tele-MANAS, free support:{" "}
              <a href="tel:14416" className="font-bold underline underline-offset-4">
                14416
              </a>
            </li>
            <li>
              Emergency:{" "}
              <a href="tel:112" className="font-bold underline underline-offset-4">
                112
              </a>
            </li>
          </ul>
        </>
      );
  }
}
