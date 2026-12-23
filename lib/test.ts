// The chapter test: types and scoring. Pure, so the browser and the checks use the same code.
import { ENOUGH_QUESTIONS, MARKS, TIME_BANDS } from "./test-config.ts";

export type Difficulty = "easy" | "medium" | "hard";
export const DIFFICULTIES: Difficulty[] = ["easy", "medium", "hard"];

/** A saved Manglish line: shown in English letters, played from /audio/. */
export type Voice = { display: string; src: string; seconds: number };

export type TestQuestion = {
  id: string;
  subject: string;
  chapter: string;
  topic: string;
  /** The lesson slide that teaches it, where we have the lesson. */
  slide: string | null;
  difficulty: Difficulty;
  question: string;
  options: string[];
  answer: number;
  why: string;
  /** A saved spoken explanation for each wrong option, or null. */
  voice: (Voice | null)[];
};

export type Response = { choice: number | null; seconds: number; marked: boolean };
export const EMPTY: Response = { choice: null, seconds: 0, marked: false };

export type Outcome = "correct" | "wrong" | "unattempted";
export const outcome = (q: Pick<TestQuestion, "answer">, r: Pick<Response, "choice">): Outcome =>
  r.choice === null ? "unattempted" : r.choice === q.answer ? "correct" : "wrong";
export const marksFor = (o: Outcome) => MARKS[o];

export type Pace = "fast" | "ideal" | "over";
export const pace = (seconds: number): Pace => (seconds < TIME_BANDS.fast ? "fast" : seconds <= TIME_BANDS.ideal ? "ideal" : "over");

type Tally = { correct: number; wrong: number; unattempted: number };
const tally = (): Tally => ({ correct: 0, wrong: 0, unattempted: 0 });

export type Area = { name: string; asked: number; correct: number; enough: boolean; share: number };
export type NextStep = { topic: string; chapter: string; slide: string | null; missed: number; asked: number };

export function score(questions: TestQuestion[], responses: Response[], topicName: (id: string) => string = (id) => id) {
  if (questions.length !== responses.length) throw new Error("Every question needs a response");
  const counts = tally();
  const time = { fast: { correct: 0, wrong: 0 }, ideal: { correct: 0, wrong: 0 }, over: { correct: 0, wrong: 0 } };
  const byDifficulty = Object.fromEntries(DIFFICULTIES.map((d) => [d, tally()])) as Record<Difficulty, Tally>;
  const chapters = new Map<string, Tally>();
  const topics = new Map<string, Tally & { chapter: string; missedBySlide: Map<string, number> }>();
  let seconds = 0;

  questions.forEach((q, i) => {
    const r = responses[i];
    const o = outcome(q, r);
    counts[o] += 1;
    seconds += r.seconds;
    if (o !== "unattempted") time[pace(r.seconds)][o] += 1;
    byDifficulty[q.difficulty][o] += 1;
    if (!chapters.has(q.chapter)) chapters.set(q.chapter, tally());
    chapters.get(q.chapter)![o] += 1;
    if (!topics.has(q.topic)) topics.set(q.topic, { ...tally(), chapter: q.chapter, missedBySlide: new Map() });
    const t = topics.get(q.topic)!;
    t[o] += 1;
    if (o !== "correct" && q.slide) t.missedBySlide.set(q.slide, (t.missedBySlide.get(q.slide) ?? 0) + 1);
  });

  const attempted = counts.correct + counts.wrong;
  const area = (name: string, t: Tally): Area => {
    const asked = t.correct + t.wrong + t.unattempted;
    return { name, asked, correct: t.correct, enough: asked >= ENOUGH_QUESTIONS, share: asked ? t.correct / asked : 0 };
  };

  // The weakest topics first: lowest share right, then the most missed. Only topics with a miss.
  const next: NextStep[] = [...topics]
    .map(([id, t]) => ({ id, t, a: area(topicName(id), t) }))
    .filter(({ a }) => a.correct < a.asked)
    .sort((x, y) => x.a.share - y.a.share || y.a.asked - y.a.correct - (x.a.asked - x.a.correct))
    .slice(0, 3)
    .map(({ t, a }) => ({
      topic: a.name,
      chapter: t.chapter,
      slide: [...t.missedBySlide].sort((x, y) => y[1] - x[1])[0]?.[0] ?? null,
      missed: a.asked - a.correct,
      asked: a.asked,
    }));

  return {
    total: questions.length,
    ...counts,
    attempted,
    marks: counts.correct * MARKS.correct + counts.wrong * MARKS.wrong + counts.unattempted * MARKS.unattempted,
    maxMarks: questions.length * MARKS.correct,
    marksLost: -counts.wrong * MARKS.wrong,
    /** Correct out of attempted. Null when nothing was attempted. */
    accuracy: attempted ? counts.correct / attempted : null,
    seconds,
    average: questions.length ? seconds / questions.length : 0,
    time,
    byDifficulty,
    chapters: [...chapters].map(([name, t]) => area(name, t)),
    topics: [...topics].map(([id, t]) => area(topicName(id), t)),
    next,
  };
}
export type Score = ReturnType<typeof score>;

export const percent = (share: number | null) => (share === null ? "—" : `${Math.round(share * 100)}%`);
export const minutes = (seconds: number) => {
  const s = Math.round(seconds);
  return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, "0")} s`;
};

/** What a finished test keeps in this tab: the questions asked, in order, and the answers. */
export type Finished = { ids: string[]; responses: Response[] };
export const STORE = "test:last";
/** The first test, and the stage it was for. */
export const FIRST_STORE = "start:test";
export const STAGE_STORE = "start:stage";
export type StageChoice = { stage: string; tags: string[] };
