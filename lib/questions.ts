// Server only: reads the question bank, including the `speech` text.
import bank from "../content/cell-questions.json" with { type: "json" };
import lesson from "../content/cell-lesson.json" with { type: "json" };
import { toLine, type Line } from "./line.ts";

/** What the browser gets. `explain` has one line per option, and none for the answer. */
export type Question = {
  id: string;
  slide: number;
  question: string;
  options: string[];
  answer: number;
  explain: (Line | null)[];
};

const pick = ({ id, question, options, answer }: (typeof bank.topic)[number]) => ({ id, question, options, answer });

export const praise = bank.praise.map((p) => toLine("questions", p));

/** The end-of-topic questions. Throws on a mistake in the bank, so it stops the build. */
export const topicQuestions: Question[] = bank.topic.map((q) => {
  const slide = lesson.slides.findIndex((s) => s.id === q.slide);
  const complete = q.options.every((_, i) => Boolean(q.explain[i]) === (i !== q.answer));
  if (slide === -1 || !q.options[q.answer] || !complete) throw new Error(`Check question ${q.id}`);
  return { ...pick(q), slide, explain: q.explain.map((e) => (e ? toLine("questions", e) : null)) };
});

/** Every line that needs audio, for scripts/build-saved-audio.mts. */
export const questionSpeech: string[] = [
  ...bank.praise,
  ...bank.topic.flatMap((q) => q.explain.filter((e) => e !== null)),
  ...bank.skip.map((q) => q.explain),
];
