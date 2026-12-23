"use client";

import { useMemo, useSyncExternalStore } from "react";
import { STORE, type Finished, type Response, type TestQuestion } from "@/lib/test";

const subscribe = () => () => {};

/**
 * The test finished in this tab, or the presenter's sample. Returns null while loading on the
 * server, and `none` when no test has been taken in this tab.
 */
export function useFinished(all: TestQuestion[], sample: Finished, presenter: boolean, key = STORE) {
  const stored = useSyncExternalStore(
    subscribe,
    () => (presenter ? "" : sessionStorage.getItem(key) ?? ""),
    () => null,
  );
  return useMemo(() => {
    if (stored === null) return null;
    let finished: Finished | null = presenter ? sample : null;
    if (!presenter && stored) {
      try {
        finished = JSON.parse(stored) as Finished;
      } catch {
        finished = null;
      }
    }
    if (!finished) return "none" as const;
    const questions = finished.ids.map((id) => all.find((q) => q.id === id)).filter((q): q is TestQuestion => Boolean(q));
    if (questions.length !== finished.ids.length) return "none" as const;
    const responses: Response[] = finished.responses;
    return { questions, responses, sample: presenter };
  }, [stored, all, sample, presenter]);
}
