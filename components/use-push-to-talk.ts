"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { recordingSeconds } from "@/lib/hear";

const TOO_SHORT_MS = 400;
const LONGEST_MS = 25_000; // Sarvam takes up to 30 seconds

export type MicStatus =
  | "idle"
  | "starting"
  | "listening"
  | "ready" // permission was just given, but the button had been released
  | "too-short"
  | "blocked"
  | "no-mic";

/** Records while the button is held. The microphone is off at all other times. */
export function usePushToTalk(onRecorded: (recording: Blob) => void) {
  const [status, setStatus] = useState<MicStatus>("idle");
  const [level, setLevel] = useState(0); // loudness, 0 to 1
  // The current hold. `end` releases it; null when the button is up.
  const hold = useRef<{ end: (keep: boolean) => void }>(null);

  const press = useCallback(async () => {
    if (hold.current) return;
    let released = false;
    const current = { end: () => void (released = true) } as { end: (keep: boolean) => void };
    hold.current = current;
    setStatus("starting");

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
      });
    } catch (error) {
      hold.current = null;
      const blocked = error instanceof DOMException && error.name === "NotAllowedError";
      setStatus(blocked ? "blocked" : "no-mic");
      return;
    }
    if (released) {
      // The permission box interrupted the hold, or it was a quick tap.
      stream.getTracks().forEach((track) => track.stop());
      setStatus("ready");
      return;
    }

    const recorder = new MediaRecorder(stream);
    const parts: Blob[] = [];
    const started = performance.now();
    const meter = new AudioContext();
    const analyser = meter.createAnalyser();
    meter.createMediaStreamSource(stream).connect(analyser);
    const samples = new Float32Array(analyser.fftSize);
    let frame = 0;
    const measure = () => {
      analyser.getFloatTimeDomainData(samples);
      const loudness = Math.sqrt(samples.reduce((sum, v) => sum + v * v, 0) / samples.length);
      setLevel(Math.min(1, loudness * 6));
      frame = requestAnimationFrame(measure);
    };
    measure();

    const limit = setTimeout(() => current.end(true), LONGEST_MS);
    current.end = (keep) => {
      if (hold.current !== current) return;
      hold.current = null;
      clearTimeout(limit);
      cancelAnimationFrame(frame);
      setLevel(0);
      const longEnough = performance.now() - started >= TOO_SHORT_MS;
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        void meter.close();
        if (!keep || !longEnough) return;
        const recording = new Blob(parts, { type: recorder.mimeType });
        recordingSeconds.set(recording, (performance.now() - started) / 1000);
        onRecorded(recording);
      };
      recorder.stop();
      setStatus(keep && !longEnough ? "too-short" : "idle");
    };
    recorder.ondataavailable = (event) => parts.push(event.data);
    recorder.start();
    setStatus("listening");
  }, [onRecorded]);

  const release = useCallback(() => {
    const current = hold.current;
    if (!current) return;
    current.end(true);
    // Still waiting for permission: let go of this hold, press() cleans up.
    if (hold.current === current) hold.current = null;
  }, []);

  const cancel = useCallback(() => {
    hold.current?.end(false);
    hold.current = null;
  }, []);

  useEffect(() => cancel, [cancel]);

  return { status, level, press, release, cancel };
}
