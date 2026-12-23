"use client";

import { Runner } from "@/components/test/test-flow";
import { useStage } from "@/components/start/use-stage";
import { FIRST_STORE, type StageChoice, type TestQuestion } from "@/lib/test";

/** The first test for the stage picked in this tab. */
export function FirstTest({ tests, fallback }: { tests: Record<string, TestQuestion[]>; fallback: StageChoice }) {
  const [choice] = useStage(fallback);
  const qs = tests[choice.stage] ?? tests[fallback.stage];
  return <Runner key={choice.stage} questions={qs} store={FIRST_STORE} next="/diagnostic/result" />;
}
