// The 60-question first test: 55 answers filled in as sample data, then the student's own 5. Pure.
import filledSample from "../content/first-test-sample.json" with { type: "json" };
import syllabus from "../content/syllabus.json" with { type: "json" };
import { MARKS, STRONG } from "./test-config.ts";
import { outcome, score, type Outcome, type Response, type TestQuestion } from "./test.ts";

/** Questions 1 to 55: filled in for the demo. */
export const FILLED = 55;
export const FIRST_TOTAL = 60;

export type Filled = { n: number; chapter: string; subject: string; outcome: Outcome };

const LETTER: Record<string, Outcome> = { R: "correct", W: "wrong", S: "unattempted" };
const subjectOf = (chapter: string) => {
  const c = syllabus.chapters.find((c) => c.title === chapter);
  if (!c) throw new Error(`first-test-sample.json: no chapter "${chapter}" in the syllabus`);
  return c.subject;
};

const FILLED_BY_STAGE: Record<string, Filled[]> = Object.fromEntries(
  Object.entries(filledSample.stages).map(([stage, blocks]) => {
    const list = blocks.flatMap((b) =>
      [...b.answers].map((letter) => {
        if (!LETTER[letter]) throw new Error(`first-test-sample.json: ${stage}, "${letter}" is not R, W or S`);
        return { chapter: b.chapter, subject: subjectOf(b.chapter), outcome: LETTER[letter] };
      }),
    );
    if (list.length !== FILLED) throw new Error(`first-test-sample.json: ${stage} has ${list.length} answers, not ${FILLED}`);
    return [stage, list.map((f, i) => ({ ...f, n: i + 1 }))];
  }),
);

export function filledFor(stage: string): Filled[] {
  const list = FILLED_BY_STAGE[stage];
  if (!list) throw new Error(`No filled-in answers for stage ${stage}`);
  return list;
}

/** A chapter's address: /chapter/<slug>. */
export const chapterSlug = (title: string) =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export type ChapterArea = {
  chapter: string;
  subject: string;
  slug: string;
  asked: number;
  right: number;
  wrong: number;
  skipped: number;
  share: number;
};
export type GridCell = { n: number; chapter: string; outcome: Outcome; live: boolean };

/** The whole first test, scored with NEET marking: the 55 filled in, then the student's own answers. */
export function firstScore(stage: string, questions: TestQuestion[], responses: Response[]) {
  const filled = filledFor(stage);
  const own = score(questions, responses);
  const grid: GridCell[] = [
    ...filled.map((f) => ({ n: f.n, chapter: f.chapter, outcome: f.outcome, live: false })),
    ...questions.map((q, i) => ({ n: FILLED + i + 1, chapter: q.chapter, outcome: outcome(q, responses[i]), live: true })),
  ];
  const subjects = new Map([...filled.map((f) => [f.chapter, f.subject] as const), ...questions.map((q) => [q.chapter, q.subject] as const)]);

  const count = (o: Outcome, cells = grid) => cells.filter((c) => c.outcome === o).length;
  const right = count("correct");
  const wrong = count("wrong");
  const skipped = count("unattempted");

  const areas: ChapterArea[] = [...subjects].map(([chapter, subject]) => {
    const cells = grid.filter((c) => c.chapter === chapter);
    const r = count("correct", cells);
    return {
      chapter,
      subject,
      slug: chapterSlug(chapter),
      asked: cells.length,
      right: r,
      wrong: count("wrong", cells),
      skipped: count("unattempted", cells),
      share: r / cells.length,
    };
  });
  // Weakest first: the lowest share right, then the most missed.
  areas.sort((a, b) => a.share - b.share || b.asked - b.right - (a.asked - a.right));

  return {
    total: grid.length,
    right,
    wrong,
    skipped,
    marks: right * MARKS.correct + wrong * MARKS.wrong + skipped * MARKS.unattempted,
    maxMarks: grid.length * MARKS.correct,
    accuracy: right + wrong ? right / (right + wrong) : null,
    grid,
    areas,
    improve: areas.filter((a) => a.share < STRONG),
    strong: areas.filter((a) => a.share >= STRONG).reverse(),
    /** Topics the student's own answers missed, with the lesson slide that teaches each, where we have one. */
    next: own.next,
  };
}
export type FirstScore = ReturnType<typeof firstScore>;
