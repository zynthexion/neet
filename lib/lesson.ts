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

/** The narration stops here, in the silence after a slide, and waits for Next. */
export const stopTime = (range: { end: number }) => range.end - 0.35;

/** What this student has done. Kept in the browser. */
export type Progress = {
  heard: number[]; // slides played to the end
  known: number[]; // slides shown to be known already
  check: {
    asked: string[]; // question IDs, oldest first
    wrong: number; // in this attempt
    replay: number | null; // the slide to hear again before the next question
    result: "done" | "revise" | null;
  };
};

export const NO_PROGRESS: Progress = {
  heard: [],
  known: [],
  check: { asked: [], wrong: 0, replay: null, result: null },
};

/** Slides open in order. Once open, a slide stays open. */
export function isOpen({ heard, known }: Progress, slide: number) {
  const passed = (i: number) => heard.includes(i) || known.includes(i);
  return slide === 0 || passed(slide) || passed(slide - 1);
}

export function loadProgress(lessonId: string): Progress {
  try {
    const saved = JSON.parse(localStorage.getItem(`progress:${lessonId}`) ?? "{}");
    return { ...NO_PROGRESS, ...saved, check: { ...NO_PROGRESS.check, ...saved.check } };
  } catch {
    return NO_PROGRESS;
  }
}

export function saveProgress(lessonId: string, progress: Progress) {
  try {
    localStorage.setItem(`progress:${lessonId}`, JSON.stringify(progress));
  } catch {
    // Storage can be blocked. It still works until the page is closed.
  }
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
    return time > 0 && time < timings.duration ? time : 0;
  } catch {
    return 0;
  }
}
