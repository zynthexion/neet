"use client";

import { useEffect, useState } from "react";
import { Calculator } from "lucide-react";
import type { VoiceStatus } from "@/components/use-voice";
import type { Board } from "@/lib/doubt";
import { cn } from "@/lib/utils";

const STEP_GAP_MS = 900; // pace without a voice
// Time to write a step: about as fast as a quick hand, within limits.
const writeMs = (text: string) => Math.min(1500, Math.max(500, text.length * 18));
const VOICE_WAIT_MS = 4000;

type Props = {
  board: Board;
  /** The answer was prepared in advance, not made just now. */
  saved: boolean;
  voiceStatus: VoiceStatus;
  voiceProgress: () => number;
};

/**
 * The steps are written on one after another, the way a teacher would. The first one
 * comes at once. The rest are spread evenly across the spoken answer.
 */
export function Smartboard({ board, saved, voiceStatus, voiceProgress }: Props) {
  const { given, formula, steps, result } = board;
  const total = steps.length + (result ? 1 : 0); // the result comes last
  const [shown, setShown] = useState(1);

  useEffect(() => {
    const showNext = () => setShown((n) => Math.min(total, n + 1));
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const now = setTimeout(() => setShown(total));
      return () => clearTimeout(now);
    }
    if (voiceStatus === "speaking") {
      const timer = setInterval(() => {
        const due = Math.floor(voiceProgress() * total) + 1;
        setShown((n) => Math.min(total, Math.max(n, due)));
      }, 100);
      return () => clearInterval(timer);
    }
    // No voice, or it is late: carry on without it.
    let timer: ReturnType<typeof setInterval>;
    const wait = setTimeout(
      () => {
        showNext();
        timer = setInterval(showNext, STEP_GAP_MS);
      },
      voiceStatus === "preparing" ? VOICE_WAIT_MS : STEP_GAP_MS,
    );
    return () => {
      clearTimeout(wait);
      clearInterval(timer);
    };
  }, [voiceStatus, voiceProgress, total]);

  return (
    <section
      aria-label="Smartboard"
      // First on a phone, where the answer text would push it off the screen.
      className="flex flex-col gap-4 rounded-3xl bg-primary p-5 text-primary-foreground max-lg:order-first md:gap-[2.5vh] md:p-10"
    >
      {saved && (
        <p className="self-start rounded-full border-2 border-current px-3 text-base font-semibold md:text-xl lg:hidden">
          Saved answer
        </p>
      )}
      <h3 className="font-heading text-[clamp(1.5rem,min(3vw,5vh),3.25rem)] leading-tight font-bold">
        {board.title}
      </h3>
      {given && formula && (
        // What was heard and the rule to use, up first, so a wrong number is seen at once.
        <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-1.5 border-b-2 border-primary-foreground/25 pb-3 text-[clamp(1.125rem,min(2vw,3.4vh),2.125rem)] leading-tight font-medium md:gap-x-8 md:gap-y-[1vh] md:pb-[2vh]">
          {[
            { name: "Given", values: given },
            { name: "Formula", values: formula },
          ].map(({ name, values }) => (
            <div key={name} className="contents">
              <dt className="text-primary-foreground/75">{name}</dt>
              <dd className="flex flex-wrap gap-x-[1.5em] gap-y-1">
                {values.map((value) => (
                  <span key={value} className="whitespace-nowrap">
                    {value}
                  </span>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      )}
      <ol className="flex flex-col gap-3 text-[clamp(1.25rem,min(2.4vw,4vh),2.5rem)] leading-tight font-medium md:gap-[2vh]">
        {steps.map((step, i) => (
          <li key={i} className={cn("flex gap-4", i >= shown && "invisible")}>
            <span className={cn("w-[1ch] shrink-0 font-heading font-bold", i < shown && "board-step")}>{i + 1}</span>
            <Chalk text={step} writing={i < shown} />
          </li>
        ))}
      </ol>
      {result && (
        <div className={cn("mt-auto flex flex-col gap-1", shown < total && "invisible")}>
          <p className="font-heading text-[clamp(1.375rem,min(2.6vw,4.4vh),2.75rem)] leading-tight font-bold">
            {/* Never split "≈ 34.69 m" across two lines. */}
            <Chalk text={result.replace(/(≈ )?(-?[\d.]+) /g, (value) => value.replaceAll(" ", "\u00a0"))} writing={shown === total} />
          </p>
          <p
            className={cn("flex items-center gap-2 text-base md:text-xl", shown === total && "board-step")}
            style={{ animationDelay: `${writeMs(result)}ms` }}
          >
            <Calculator aria-hidden className="size-5 md:size-6" />
            Checked by calculator
          </p>
        </div>
      )}
    </section>
  );
}

/**
 * Written on word by word, in reading order. Wiping the whole step at once showed a short
 * second line in full while the first was still half written, which looked cut off.
 */
function Chalk({ text, writing }: { text: string; writing: boolean }) {
  // Split on ordinary spaces only, so "≈ 34.69 m" stays together.
  const words = text.split(" ");
  // One word at a time, each taking its share of the letters, like a pen moving along.
  const perLetter = writeMs(text) / words.join("").length;
  const starts = words.map((_, i) => words.slice(0, i).join("").length * perLetter);
  return (
    <span>
      {words.map((word, i) => {
        const start = starts[i];
        return (
          <span key={i}>
            {i > 0 && " "}
            <span
              data-word
              className={cn("inline-block", writing && "board-word")}
              style={writing ? { animationDelay: `${Math.round(start)}ms`, animationDuration: `${Math.round(word.length * perLetter)}ms` } : undefined}
            >
              {word}
            </span>
          </span>
        );
      })}
    </span>
  );
}
