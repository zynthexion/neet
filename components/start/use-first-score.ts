"use client";

import { useMemo } from "react";
import { useFinished } from "@/components/test/use-finished";
import { useStage } from "@/components/start/use-stage";
import { firstScore, type FirstScore } from "@/lib/first-test";
import { FIRST_STORE, type Finished, type StageChoice, type TestQuestion } from "@/lib/test";

export type FirstSample = { choice: StageChoice; finished: Finished };

/**
 * The first test, scored: this tab's own (`own`, with the stage picked here), and Meera's
 * (`meera`, sample data) to show when there is none. Null while loading on the server.
 */
export function useFirstScore(all: TestQuestion[], sample: FirstSample, presenter = false) {
  const mine = useFinished(all, sample.finished, presenter, FIRST_STORE);
  const [picked, , chosen] = useStage(sample.choice);
  const meera = useMemo(
    () => firstScore(sample.choice.stage, sample.finished.ids.map((id) => all.find((q) => q.id === id)!), sample.finished.responses),
    [all, sample],
  );
  return useMemo(() => {
    if (mine === null) return null;
    const own: FirstScore | null = mine !== "none" && !mine.sample ? firstScore(picked.stage, mine.questions, mine.responses) : null;
    // Whose plan to show: this tab's own test; else the stage picked here, with no test yet; else Meera's.
    const view = own
      ? { choice: picked, score: own as FirstScore | null, isSample: false }
      : chosen
        ? { choice: picked, score: null, isSample: false }
        : { choice: sample.choice, score: meera as FirstScore | null, isSample: true };
    return { own, meera, picked, chosen, view };
  }, [mine, meera, picked, chosen, sample.choice]);
}
