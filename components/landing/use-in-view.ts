"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

/** True once the element has come into view. It stays true: each demo plays once by itself. */
export function useInView<T extends Element>(threshold = 0.35) {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setSeen(true);
          observer.disconnect();
        }
      },
      { threshold },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [seen, threshold]);
  return [ref, seen] as const;
}

const QUERY = "(prefers-reduced-motion: reduce)";
const subscribe = (changed: () => void) => {
  const list = matchMedia(QUERY);
  list.addEventListener("change", changed);
  return () => list.removeEventListener("change", changed);
};

/** With reduced motion, demos show their finished state and nothing plays by itself. */
export function useReducedMotion() {
  return useSyncExternalStore(
    subscribe,
    () => matchMedia(QUERY).matches,
    () => false,
  );
}

/**
 * Steps through a scripted demo once it is in view: `step` goes 0, 1, 2… with the given
 * gaps in milliseconds. With reduced motion it jumps to the last step. `replay` starts again.
 */
export function useScript(gaps: number[], seen: boolean) {
  const reduced = useReducedMotion();
  const [step, setStep] = useState(0);
  const [run, setRun] = useState(0);
  const last = gaps.length;
  useEffect(() => {
    if (!seen || reduced) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    let at = 0;
    gaps.forEach((gap, i) => {
      at += gap;
      timers.push(setTimeout(() => setStep(i + 1), at));
    });
    return () => timers.forEach(clearTimeout);
    // `gaps` is a fixed list for each demo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seen, reduced, run]);
  const replay = () => {
    setStep(0);
    setRun((r) => r + 1);
  };
  return { step: reduced ? last : step, done: reduced || step === last, replay };
}
