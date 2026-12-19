"use client";

import { useEffect, useState } from "react";
import type { VoiceStatus } from "@/components/use-voice";
import type { Board } from "@/lib/doubt";
import { cn } from "@/lib/utils";

const STEP_GAP_MS = 900; // pace without a voice
const VOICE_WAIT_MS = 4000;

type Props = {
  board: Board;
  voiceStatus: VoiceStatus;
  voiceProgress: () => number;
};

/**
 * The steps are written on one after another, the way a teacher would. The first one
 * comes at once. The rest are spread evenly across the spoken answer.
 */
export function Smartboard({ board, voiceStatus, voiceProgress }: Props) {
  const total = board.steps.length;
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
      <h3 className="font-heading text-[clamp(1.5rem,min(3vw,5vh),3.25rem)] leading-tight font-bold">
        {board.title}
      </h3>
      <ol className="flex flex-col gap-3 text-[clamp(1.25rem,min(2.4vw,4vh),2.5rem)] leading-tight font-medium md:gap-[2vh]">
        {board.steps.map((step, i) => (
          <li key={i} className={cn("flex gap-4", i < shown ? "board-step" : "invisible")}>
            <span className="w-[1ch] shrink-0 font-heading font-bold">{i + 1}</span>
            <span>{step}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
