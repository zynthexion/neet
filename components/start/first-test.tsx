"use client";

import { Runner } from "@/components/test/test-flow";
import { useStage } from "@/components/start/use-stage";
import { filledFor } from "@/lib/first-test";
import { FIRST_STORE, type StageChoice, type TestQuestion } from "@/lib/test";

/** The first test for the stage picked in this tab: 55 sample answers filled in, then 5 to answer. */
export function FirstTest({ tests, fallback }: { tests: Record<string, TestQuestion[]>; fallback: StageChoice }) {
  const [choice] = useStage(fallback);
  const qs = tests[choice.stage] ?? tests[fallback.stage];
  const stage = tests[choice.stage] ? choice.stage : fallback.stage;
  return <Runner key={stage} questions={qs} store={FIRST_STORE} next="/diagnostic/result" filled={filledFor(stage)} />;
}
