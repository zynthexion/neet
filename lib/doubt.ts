/** What the browser gets back for a doubt. Shared by the API route and the screen. */
export type Board = { title: string; steps: string[] };

/** A spoken version, at /api/speech/[id]. `seconds` is an estimate. */
export type Voice = { id: string; seconds: number };

export type DoubtReply =
  | { kind: "answer"; display: string; source: string; board: Board; voice: Voice }
  | { kind: "unsure"; display: string; voice: Voice }
  | { kind: "declined"; display: string; voice: Voice }
  // Never spoken: reading it aloud in a shared room could embarrass the student.
  | { kind: "distress" };

export const MAX_DOUBT_LENGTH = 500;
