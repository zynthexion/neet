import type { Spoken } from "./line.ts";

/** What the browser gets back for a doubt. Shared by the API route and the screen. */
export type Board = {
  title: string;
  steps: string[];
  // For numericals. `result` is only ever set when lib/calculator.ts has checked the steps.
  given?: string[];
  formula?: string[];
  result?: string;
};

export type DoubtReply =
  | {
      kind: "answer";
      saved: boolean; // true: written and recorded in advance, and labelled so
      display: string;
      source: string | null; // the lesson slide, or null for a Physics numerical
      board: Board;
      voice: Spoken;
    }
  | { kind: "unsure"; display: string; voice: Spoken }
  | { kind: "declined"; display: string; voice: Spoken }
  // Never spoken: reading it aloud in a shared room could embarrass the student.
  | { kind: "distress" };

export const MAX_DOUBT_LENGTH = 500;
