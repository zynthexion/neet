"use client";

import { useEffect, useRef, useState } from "react";

const HOLD_MS = 3000; // the finished slide stays a moment before it plays again

/**
 * The time on a landing-page slide, in seconds of the lesson's narration.
 * Silent: once in view, a clock runs at the narration's own pace, holds, then plays again.
 * With `sound`, the clock is the saved narration, played by the returned `audio` element; `stop` is called when the slide ends.
 */
export function useSlideClock({
  start,
  end,
  seen,
  reduced,
  sound,
  stop,
}: {
  start: number;
  end: number;
  seen: boolean;
  reduced: boolean;
  sound: boolean;
  stop: () => void;
}) {
  const audio = useRef<HTMLAudioElement>(null);
  const [time, setTime] = useState(start);

  useEffect(() => {
    if (!seen || reduced || sound) return;
    let frame = 0;
    let hold: ReturnType<typeof setTimeout>;
    const run = () => {
      const began = performance.now();
      const tick = () => {
        const t = start + (performance.now() - began) / 1000;
        setTime(Math.min(t, end));
        if (t < end) frame = requestAnimationFrame(tick);
        else hold = setTimeout(run, HOLD_MS);
      };
      frame = requestAnimationFrame(tick);
    };
    run();
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(hold);
    };
  }, [seen, reduced, sound, start, end]);

  useEffect(() => {
    const a = audio.current;
    if (!sound || !a) return;
    let frame = 0;
    const tick = () => {
      setTime(a.currentTime);
      if (a.currentTime >= end) {
        a.pause();
        stop();
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    a.currentTime = start;
    a.play()
      .then(() => (frame = requestAnimationFrame(tick)))
      .catch(stop);
    return () => {
      cancelAnimationFrame(frame);
      a.pause();
    };
    // `stop` only sets state; leaving it out keeps a new function from restarting the sound.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sound, start, end]);

  return { time: reduced && !sound ? end : time, audio };
}
