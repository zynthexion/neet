"use client";

import { useState } from "react";
import { RotateCcw, Volume2 } from "lucide-react";
import { Smartboard } from "@/components/smartboard";
import { useInView } from "@/components/landing/use-in-view";
import { useVoice } from "@/components/use-voice";
import type { Board } from "@/lib/doubt";

type Props = { answer: { doubt: string; board: Board; src: string; seconds: number } };

/** The Physics example written on the board step by step, with the calculator check last. */
export function NumericalDemo({ answer }: Props) {
  const [ref, seen] = useInView<HTMLDivElement>();
  const voice = useVoice();
  const [run, setRun] = useState(0);

  const again = (withVoice: boolean) => {
    voice.stop();
    setRun((r) => r + 1);
    if (withVoice) voice.play({ src: answer.src, seconds: answer.seconds }, { chime: true });
  };

  return (
    <div ref={ref} data-testid="numerical-demo" className="flex flex-col gap-3">
      <p className="self-end rounded-2xl rounded-br-md bg-phy-wash px-4 py-2.5 text-body text-pretty text-phy-deep">{answer.doubt}</p>
      {seen ? (
        <div className="flex flex-col">
          <Smartboard key={run} board={answer.board} saved voiceStatus={voice.status} voiceProgress={voice.progress} />
        </div>
      ) : (
        <div className="min-h-[24rem] rounded-[20px] bg-(--board)" />
      )}
      <div className="flex flex-wrap gap-4 text-small font-semibold md:text-body">
        <button type="button" onClick={() => again(false)} className="flex items-center gap-1.5 text-phy-deep underline-offset-4 hover:underline">
          <RotateCcw aria-hidden className="size-4" />
          Play again
        </button>
        <button type="button" onClick={() => again(true)} className="flex items-center gap-1.5 text-phy-deep underline-offset-4 hover:underline">
          <Volume2 aria-hidden className="size-4" />
          Hear it in Manglish
        </button>
        <span className="rounded-full border border-foreground/40 px-3 py-0.5 font-semibold text-muted-foreground">Saved answer</span>
      </div>
    </div>
  );
}
