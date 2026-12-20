import type { Mark } from "./marks.ts";

export type Timings = {
  voice: string;
  duration: number;
  lines: { slide: number; line: number; start: number; end: number }[];
};

/** What the browser gets. Never includes `speech` or `notes`. */
export type PlayerSlide = {
  id: string;
  title: string;
  points: string[];
  marks: Mark[];
  subtitles: string[];
};

// A seek can land a hair before the requested time.
const SEEK_TOLERANCE = 0.005;

/** The slide and line being narrated at `time` seconds. */
export function positionAt(timings: Timings, time: number) {
  let current = timings.lines[0];
  for (const line of timings.lines) {
    if (line.start > time + SEEK_TOLERANCE) break;
    current = line;
  }
  return { slide: current.slide, line: current.line };
}

/** Start and end of each slide, in seconds. */
export function slideRanges(timings: Timings) {
  const starts = timings.lines.filter((l) => l.line === 0).map((l) => l.start);
  return starts.map((start, i) => ({ start, end: starts[i + 1] ?? timings.duration }));
}

export function formatTime(seconds: number) {
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

// The duration is part of the key, so new audio never reuses an old position.
const storageKey = (lessonId: string, timings: Timings) =>
  `resume:${lessonId}:${timings.duration}`;

export function saveResumePoint(lessonId: string, timings: Timings, time: number) {
  try {
    localStorage.setItem(storageKey(lessonId, timings), String(time));
  } catch {
    // Storage can be blocked. Resume still works until the page is closed.
  }
}

export function loadResumePoint(lessonId: string, timings: Timings) {
  try {
    const time = Number(localStorage.getItem(storageKey(lessonId, timings)));
    return time > 0 && time < timings.duration - 0.5 ? time : 0;
  } catch {
    return 0;
  }
}
