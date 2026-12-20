"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Distress } from "@/components/distress";
import { HelperVoice } from "@/components/helper-voice";
import { Smartboard } from "@/components/smartboard";
import { MIC_MESSAGES, TalkButton, TextBox } from "@/components/talk-or-type";
import { Button } from "@/components/ui/button";
import { usePushToTalk } from "@/components/use-push-to-talk";
import { useVoice } from "@/components/use-voice";
import type { DoubtReply } from "@/lib/doubt";
import { listen } from "@/lib/hear";
import { wantsToSkip } from "@/lib/know";
import { cn } from "@/lib/utils";

// A little longer than the server's own limit, in case the server never replies.
const GIVE_UP_MS = 9000;

type State =
  | { step: "empty" }
  | { step: "hearing" }
  | { step: "unheard"; message: string }
  | { step: "note"; message: string }
  // `spoken` is true when the question came from the microphone.
  | { step: "waiting"; question: string; spoken: boolean }
  | { step: "failed"; question: string; spoken: boolean }
  | { step: "replied"; question: string; spoken: boolean; reply: DoubtReply };

type Props = {
  /** False while the lesson is on screen. */
  open: boolean;
  /** The paused slide, or null when the doubt is not about a lesson. */
  slideIndex: number | null;
  /** Doubts to tap. They have saved answers, so they work without the internet. */
  rehearsed: string[];
  /** The student said "I know this". Opens its question, or returns why it cannot. */
  onKnowThis?: () => string | null;
  /** The way out: back to the lesson, or Home. */
  exitLabel: ReactNode;
  onExit: () => void;
};

export function DoubtPanel({ open, slideIndex, rehearsed, onKnowThis, exitLabel, onExit }: Props) {
  const [text, setText] = useState("");
  const [state, setState] = useState<State>({ step: "empty" });
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const request = useRef<AbortController>(null);
  const { status: voiceStatus, play: playVoice, stop: stopVoice, progress } = useVoice();

  /** Starts a new doubt: cancels the old one and silences its answer. */
  const begin = useCallback(() => {
    request.current?.abort();
    stopVoice();
    scrollRef.current?.scrollTo(0, 0);
    return (request.current = new AbortController());
  }, [stopVoice]);

  const ask = useCallback(
    async (question: string, spoken: boolean) => {
      const { signal } = begin();
      if (onKnowThis && wantsToSkip(question)) {
        setText("");
        const message = onKnowThis();
        setState(message ? { step: "note", message } : { step: "empty" });
        return;
      }
      setState({ step: "waiting", question, spoken });
      try {
        const response = await fetch("/api/doubt", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ question, slide: slideIndex }),
          signal: AbortSignal.any([signal, AbortSignal.timeout(GIVE_UP_MS)]),
        });
        if (!response.ok) throw new Error("No answer");
        const reply = (await response.json()) as DoubtReply;
        if (signal.aborted) return;
        setState({ step: "replied", question, spoken, reply });
        setText("");
        if (reply.kind !== "distress") playVoice(reply.voice, { chime: true });
      } catch {
        if (signal.aborted) return;
        setState({ step: "failed", question, spoken });
        // Keep the doubt in the box, ready to correct or send again.
        setText(question);
      }
    },
    [begin, onKnowThis, playVoice, slideIndex],
  );

  const hear = useCallback(
    async (recording: Blob) => {
      const { signal } = begin();
      setState({ step: "hearing" });
      try {
        const heard = await listen(recording, signal);
        if (signal.aborted) return;
        if (heard) await ask(heard, true);
        else setState({ step: "unheard", message: "No words came through. Hold and speak again." });
      } catch {
        if (signal.aborted) return;
        setState({ step: "unheard", message: "That didn\u2019t go through. Try again, or pick a doubt below." });
      }
    },
    [ask, begin],
  );

  const mic = usePushToTalk(hear);
  const { cancel: cancelMic } = mic;

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus({ preventScroll: true });
    // Going back to the lesson drops everything that is still going on here.
    return () => {
      request.current?.abort();
      stopVoice();
      cancelMic();
    };
  }, [open, stopVoice, cancelMic]);

  const busy = state.step === "waiting" || state.step === "hearing";

  async function askRehearsed(question: string) {
    await ask(question, false);
    inputRef.current?.focus({ preventScroll: true });
  }

  async function askTyped() {
    const question = text.trim();
    if (!question || busy) return;
    await ask(question, false);
    inputRef.current?.focus({ preventScroll: true });
  }

  function holdMic() {
    // An answer that is still on its way must not start talking over the student.
    begin();
    if (busy) setState({ step: "empty" });
    void mic.press();
  }

  const micMessage = MIC_MESSAGES[mic.status];
  const voice = state.step === "replied" && state.reply.kind !== "distress" ? state.reply.voice : null;
  const saved = state.step === "replied" && state.reply.kind === "answer" && state.reply.saved;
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
          <div className="flex flex-col gap-5 px-2 md:gap-[5vh] md:px-14">
            <h2 className="font-heading text-[clamp(2.25rem,min(5vw,9vh),5.5rem)] leading-none font-bold">
              What&rsquo;s your doubt?
            </h2>
            <Rehearsed doubts={rehearsed} onPick={askRehearsed} />
          </div>
        ) : (
          <div className="flex flex-col gap-4 px-2 pt-2 md:gap-[3vh] md:px-14 md:pt-4 lg:pr-0">
            {"question" in state && (
              <p className="text-lg text-pretty break-words text-muted-foreground md:text-2xl">
                {state.spoken ? "We heard: " : <span className="sr-only">You asked: </span>}
                {state.question}
              </p>
            )}
            {state.step === "hearing" && <p className={statusText}>Listening back&hellip;</p>}
            {(state.step === "unheard" || state.step === "note") && (
              <p role="alert" className={statusText}>
                {state.message}
              </p>
            )}
            {state.step === "waiting" && (
              <p className={statusText}>
                Looking through the lesson&hellip;
              </p>
            )}
            {state.step === "failed" && (
              <p role="alert" className={statusText}>
                That didn&rsquo;t go through. Please try again.
              </p>
            )}
            {(state.step === "failed" || state.step === "unheard") && (
              <Rehearsed doubts={rehearsed} onPick={askRehearsed} />
            )}
            {voice && (
              <HelperVoice
                status={voiceStatus}
                saved={saved}
                onStop={stopVoice}
                onPlay={() => playVoice(voice)}
              />
            )}
            {state.step === "replied" && <Reply reply={state.reply} />}
          </div>
        )}
        {board && (
          <Smartboard board={board} saved={saved} voiceStatus={voiceStatus} voiceProgress={progress} />
        )}
      </div>

      {micMessage && (
        <p role="status" className="px-2 text-base font-medium md:px-14 md:text-xl">
          {micMessage}
        </p>
      )}

      <div className="flex shrink-0 flex-col gap-3 lg:flex-row lg:gap-5">
        <TalkButton
          status={mic.status}
          level={mic.level}
          onHold={holdMic}
          onRelease={mic.release}
        />
        <TextBox
          ref={inputRef}
          value={text}
          onChange={setText}
          onSubmit={askTyped}
          busy={busy}
          label="Type your doubt"
          placeholder={state.step === "replied" ? "Another doubt?" : "Type your doubt"}
        />
        <Button
          onClick={() => {
            // Now, not when the lesson starts: the two must never talk at once.
            begin();
            onExit();
          }}
          className="h-16 rounded-2xl text-xl font-semibold md:h-20 md:px-10 md:text-3xl [&_svg:not([class*='size-'])]:size-6"
        >
          {exitLabel}
        </Button>
      </div>
    </>
  );
}

const statusText = "text-[clamp(1.25rem,2.1vw,2.25rem)] font-medium";

function Rehearsed({ doubts, onPick }: { doubts: string[]; onPick: (doubt: string) => void }) {
  return (
    <ul aria-label="Doubts to try" className="flex flex-col items-start gap-2 md:gap-[1.6vh]">
      {doubts.map((doubt) => (
        <li key={doubt}>
          <button
            type="button"
            onClick={() => onPick(doubt)}
            className="cursor-pointer rounded-2xl bg-secondary px-4 py-2.5 text-left text-[clamp(1.0625rem,min(1.7vw,3vh),1.875rem)] leading-snug font-medium hover:bg-[#C4BFD6] focus-visible:outline-3 focus-visible:outline-ring md:px-6"
          >
            {doubt}
          </button>
        </li>
      ))}
    </ul>
  );
}

const replyText = "max-w-[46ch] text-[clamp(1.25rem,min(2.1vw,3.3vh),2.25rem)] leading-snug font-medium text-pretty";

function Reply({ reply }: { reply: DoubtReply }) {
  switch (reply.kind) {
    case "answer":
      return (
        <>
          <p className={replyText}>{reply.display}</p>
          <p className="text-base text-muted-foreground md:text-xl">
            {reply.source ? (
              <>From the lesson slide &ldquo;{reply.source}&rdquo;</>
            ) : (
              // A numerical: from the prepared example, or worked out just now.
              reply.saved ? "Prepared Physics example" : "From our Physics notes"
            )}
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
      return <Distress />;
  }
}

