/** What the browser gets back for a doubt. Shared by the API route and the screen. */
export type Board = { title: string; steps: string[] };

export type DoubtReply =
  | { kind: "answer"; display: string; source: string; board: Board }
  | { kind: "unsure" }
  | { kind: "declined"; display: string }
  | { kind: "distress" };

export const MAX_DOUBT_LENGTH = 500;
