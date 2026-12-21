"use client";

import { Check, Mic, RotateCcw, X } from "lucide-react";
import { AnuAvatar } from "@/components/study-together";
import { useInView, useScript } from "@/components/landing/use-in-view";
import { cn } from "@/lib/utils";

// Scripted, like the presenter preview: Anu is sample data, and nothing is sent.
const GAPS = [1200, 1600, 1800, 2200];

/** Two phones on the same lesson: each gets their own question, and one helps the other. */
export function TogetherDemo() {
  const [ref, seen] = useInView<HTMLDivElement>();
  const { step, done, replay } = useScript(GAPS, seen);

  return (
    <div ref={ref} data-testid="together-demo" data-step={step} className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3 md:gap-5">
        <Phone
          who="You"
          avatar={<span aria-hidden className="flex size-9 items-center justify-center rounded-full bg-bio-wash font-heading font-semibold text-bio-deep">Y</span>}
          question="Which of these has no membrane?"
          chosen="Ribosome"
          right
          step={step}
        />
        <Phone
          who="Anu"
          avatar={<AnuAvatar />}
          question="Which one packs materials and sends them out?"
          chosen={step >= 4 ? "Golgi apparatus" : "Lysosome"}
          right={step >= 4}
          step={step}
        />
      </div>
      <div className="min-h-[3.5rem]" aria-live="polite">
        {step === 3 && (
          <p className="nudge-in flex items-center gap-2 rounded-2xl bg-ink-wash px-4 py-3 text-body text-ink">
            <Mic aria-hidden className="size-5 shrink-0" />
            You explain to Anu, out loud: the Golgi packs it and sends it out.
          </p>
        )}
        {step >= 4 && (
          <p className="nudge-in flex items-center gap-2 rounded-2xl bg-bio-wash px-4 py-3 text-body font-semibold text-bio-deep">
            <Check aria-hidden className="size-5 shrink-0" />
            Anu got it. You both carry on together.
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-small text-muted-foreground">Anu is sample data. This is scripted.</p>
        {done && (
          <button type="button" onClick={replay} className="flex items-center gap-1.5 text-small font-semibold text-ink underline-offset-4 hover:underline md:text-body">
            <RotateCcw aria-hidden className="size-4" />
            Play again
          </button>
        )}
      </div>
    </div>
  );
}

type PhoneProps = { who: string; avatar: React.ReactNode; question: string; chosen: string; right: boolean; step: number };

function Phone({ who, avatar, question, chosen, right, step }: PhoneProps) {
  return (
    <div className="flex min-h-[19rem] flex-col gap-3 rounded-[28px] border-[6px] border-foreground/85 bg-card p-3 shadow-lift md:p-4">
      <div className="flex items-center gap-2">
        {avatar}
        <p className="font-semibold">{who}</p>
      </div>
      <div className="rounded-xl border border-line bg-white p-3">
        <p className="text-small text-muted-foreground">Cell lesson</p>
        <p className="font-heading leading-tight font-semibold">Ribosome: no membrane</p>
      </div>
      {step >= 1 && (
        <p className="nudge-in text-small leading-snug font-semibold md:text-body">{question}</p>
      )}
      {step >= 2 && (
        <p
          key={chosen}
          className={cn(
            "nudge-in mt-auto flex items-center gap-1.5 rounded-xl border px-3 py-2 text-small font-semibold md:text-body",
            right ? "border-bio bg-bio-wash text-bio-deep" : "border-chem/50 bg-chem-wash text-chem-deep",
          )}
        >
          {right ? <Check aria-hidden className="size-4 shrink-0" /> : <X aria-hidden className="size-4 shrink-0" />}
          {chosen}
        </p>
      )}
    </div>
  );
}
