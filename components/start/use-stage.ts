"use client";

import { useSyncExternalStore } from "react";
import { STAGE_STORE, type StageChoice } from "@/lib/test";

const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** The stage picked in this tab, or `fallback` (Meera's). Kept for this tab only. */
export function useStage(fallback: StageChoice): [StageChoice, (c: StageChoice) => void, boolean] {
  const raw = useSyncExternalStore(subscribe, () => sessionStorage.getItem(STAGE_STORE), () => null);
  let choice = fallback;
  if (raw) {
    try {
      choice = JSON.parse(raw) as StageChoice;
    } catch {}
  }
  const set = (c: StageChoice) => {
    sessionStorage.setItem(STAGE_STORE, JSON.stringify(c));
    listeners.forEach((l) => l());
  };
  return [choice, set, raw !== null];
}
