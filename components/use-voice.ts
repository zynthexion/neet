"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Voice } from "@/lib/doubt";

const GIVE_UP_MS = 10_000;

export type VoiceStatus = "off" | "preparing" | "speaking" | "stopped" | "done" | "failed";

/** Plays one spoken answer at a time. */
export function useVoice() {
  const [status, setStatus] = useState<VoiceStatus>("off");
  const audioRef = useRef<HTMLAudioElement>(null);
  const estimate = useRef(0);

  /** Silences the current answer and ignores anything it does afterwards. */
  const release = useCallback(() => {
    const audio = audioRef.current;
    audioRef.current = null;
    audio?.pause();
  }, []);

  const stop = useCallback(() => {
    if (!audioRef.current) return;
    release();
    setStatus("stopped");
  }, [release]);

  const play = useCallback(
    (voice: Voice) => {
      release();
      const audio = new Audio(`/api/speech/${voice.id}`);
      audioRef.current = audio;
      estimate.current = voice.seconds;
      setStatus("preparing");

      const finish = (next: VoiceStatus) => {
        clearTimeout(timer);
        if (audioRef.current !== audio) return;
        release();
        setStatus(next);
      };
      const timer = setTimeout(() => finish("failed"), GIVE_UP_MS);
      audio.onplaying = () => {
        clearTimeout(timer);
        if (audioRef.current === audio) setStatus("speaking");
      };
      audio.onended = () => finish("done");
      audio.onerror = () => finish("failed");
      audio.play().catch((error: DOMException) => {
        // The browser wants a tap first. "Play again" gives it one.
        if (error.name === "NotAllowedError") finish("stopped");
      });
    },
    [release],
  );

  /** How much has been said, from 0 to 1. */
  const progress = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return 0;
    // The length is unknown until the whole answer has arrived.
    const length = Number.isFinite(audio.duration) ? audio.duration : estimate.current;
    return length > 0 ? Math.min(1, audio.currentTime / length) : 0;
  }, []);

  // Leaving the page must not leave a voice talking.
  useEffect(() => release, [release]);

  return { status, play, stop, progress };
}
