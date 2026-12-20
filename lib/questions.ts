// Server only: reads the question bank, including the `speech` text.
import bank from "../content/cell-questions.json" with { type: "json" };
import lesson from "../content/cell-lesson.json" with { type: "json" };
import { toManglish } from "./manglish.ts";
import { audioId } from "./tts.ts";

export const QUESTION_AUDIO = "audio/cell/questions";

/** Something the Doubt helper says: Manglish for the screen, and saved audio. */
export type Line = { display: string; src: string; seconds: number };

/** What the browser gets. `explain` has one line per option, and none for the answer. */
export type Question = {
  id: string;
  slide: number;
  question: string;
  options: string[];
  answer: number;
  explain: (Line | null)[];
};

const toLine = (speech: string): Line => ({
  display: toManglish(speech),
  src: `/${QUESTION_AUDIO}/${audioId("answer", speech)}.mp3`,
  seconds: speech.length * 0.079,
});

const pick = ({ id, question, options, answer }: (typeof bank.topic)[number]) => ({ id, question, options, answer });

export const praise = bank.praise.map(toLine);

/** The end-of-topic questions. Throws on a mistake in the bank, so it stops the build. */
export const topicQuestions: Question[] = bank.topic.map((q) => {
  const slide = lesson.slides.findIndex((s) => s.id === q.slide);
  const complete = q.options.every((_, i) => Boolean(q.explain[i]) === (i !== q.answer));
  if (slide === -1 || !q.options[q.answer] || !complete) throw new Error(`Check question ${q.id}`);
  return { ...pick(q), slide, explain: q.explain.map((e) => (e ? toLine(e) : null)) };
});

/** Every line that needs audio, for scripts/build-question-audio.mts. */
export const allSpeech: string[] = [
  ...bank.praise,
  ...bank.topic.flatMap((q) => q.explain.filter((e) => e !== null)),
  ...bank.skip.map((q) => q.explain),
];
