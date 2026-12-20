// Server only: the rehearsed doubts and their saved answers, for when Sarvam cannot be reached.
import answers from "../content/saved-answers.json" with { type: "json" };
import lesson from "../content/cell-lesson.json" with { type: "json" };
import { checkWorking } from "./calculator.ts";
import type { Board, DoubtReply } from "./doubt.ts";
import { toLine } from "./line.ts";
import { hasManglish, toManglish } from "./manglish.ts";

type Saved = {
  id: string;
  slide: string | null; // null: not from a lesson
  doubt: string;
  also: string[];
  speech: string;
  board: Board;
};

const saved: Saved[] = answers;

/** The same doubt in the same words. Capitals, spaces and punctuation do not matter. Numbers do. */
export function sameWords(doubt: string) {
  return toManglish(doubt)
    .toLowerCase()
    .replace(/kilomet(?:re|er)s? per hour|kmph|km\s*\/\s*hr?\b/g, "kmh")
    .replace(/(\d)\s*(?:seconds?|sec)\b/g, "$1s")
    .replace(/(^|\s)[-−](?=\d)/g, "$1minus")
    .replace(/(\d)\.(?=\d)/g, "$1point")
    .replace(/(\d)[^a-z0-9]+(?=\d)/g, "$1and")
    .replace(/[^a-z0-9]/g, "");
}

// Mistakes in the file stop the build.
const byWords = new Map<string, Saved>();
for (const s of saved) {
  const { steps, result } = s.board;
  if (result) checkWorking(steps, result);
  if (hasManglish([s.board.title, ...steps].join(" "))) throw new Error(`${s.id}: the board must be in English`);
  for (const words of [s.doubt, ...s.also].map(sameWords)) {
    if (byWords.has(words) && byWords.get(words) !== s) throw new Error(`${s.id}: another doubt has the same words`);
    byWords.set(words, s);
  }
}

export const findSaved = (doubt: string) => byWords.get(sameWords(doubt)) ?? null;

export function savedReply({ speech, slide, board }: Saved): DoubtReply {
  const { display, ...voice } = toLine("saved", speech);
  const source = slide && lesson.slides.find((s) => s.id === slide)!.title;
  return { kind: "answer", saved: true, display, source, board, voice };
}

/** The doubts to tap: those about the lesson, or all of them. */
export const rehearsedDoubts = (where: "lesson" | "home") =>
  saved.filter((s) => where === "home" || s.slide).map((s) => s.doubt);

export const savedSpeech = saved.map((s) => s.speech);
