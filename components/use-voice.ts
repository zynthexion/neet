"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** `seconds` is an estimate, used until the real length is known. */
export type Spoken = { src: string; seconds: number };

const GIVE_UP_MS = 10_000;
const CHIME_LIMIT_MS = 1500; // it lasts half a second

export type VoiceStatus = "off" | "preparing" | "speaking" | "stopped" | "done" | "failed";

/** Resolves when the sound has ended, failed or taken too long. */
function playToEnd(sound: HTMLAudioElement) {
  return new Promise<void>((resolve) => {
    const done = () => {
      clearTimeout(timer);
      sound.pause();
      resolve();
    };
    const timer = setTimeout(done, CHIME_LIMIT_MS);
    sound.onended = done;
    sound.play().catch(done);
  });
}

/** Plays one spoken answer at a time. */
export function useVoice() {
  const [status, setStatus] = useState<VoiceStatus>("off");
  const audioRef = useRef<HTMLAudioElement>(null);
  const chimeRef = useRef<HTMLAudioElement>(null);
  const estimate = useRef(0);

  /** Silences the current answer and ignores anything it does afterwards. */
  const release = useCallback(() => {
    const audio = audioRef.current;
    audioRef.current = null;
    audio?.pause();
    chimeRef.current?.pause();
  }, []);

  const stop = useCallback(() => {
    if (!audioRef.current) return;
    release();
    setStatus("stopped");
  }, [release]);

  /** With `chime`, a short sound comes first, while the voice is still loading. */
  const play = useCallback(
    (voice: Spoken, { chime = false } = {}) => {
      release();
      const audio = new Audio(voice.src);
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

      const speak = () => {
        if (audioRef.current !== audio) return;
        audio.play().catch((error: DOMException) => {
          // The browser wants a tap first. "Play again" gives it one.
          if (error.name === "NotAllowedError") finish("stopped");
        });
      };
      if (!chime) return speak();
      chimeRef.current = new Audio("/audio/chime.wav");
      // Whatever happens to the chime, the answer is still spoken.
      void playToEnd(chimeRef.current).then(speak);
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
