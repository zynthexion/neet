// Server only: the chapter-test questions, built from our question banks.
import bank from "../content/cell-questions.json" with { type: "json" };
import lesson from "../content/cell-lesson.json" with { type: "json" };
import sample from "../content/sample.json" with { type: "json" };
import sampleTest from "../content/sample-test.json" with { type: "json" };
import topics from "../content/test-topics.json" with { type: "json" };
import { toLine } from "./line.ts";
import { score, type Difficulty, type Finished, type TestQuestion } from "./test.ts";

const topicOf = (slide: string) => {
  const t = topics.topics.find((t) => t.slides.includes(slide));
  if (!t) throw new Error(`No test topic for ${slide}`);
  return t.name;
};
const CELL = sample.subjects[0].chapters.find((c) => c.live === "cell")!.title;

/** In lesson order: every Cell question, end-of-topic and "I know this" alike. */
const cell: TestQuestion[] = [...bank.topic, ...bank.skip]
  .map((q) => {
    // Saved voices exist for wrong answers only: each wrong option, or one line for all of them.
    const voice = q.options.map((_, i) => {
      if (i === q.answer) return null;
      const speech = Array.isArray(q.explain) ? q.explain[i] : q.explain;
      return speech ? toLine("questions", speech) : null;
    });
    if (!q.options[q.answer] || !q.why || !["easy", "medium", "hard"].includes(q.difficulty)) throw new Error(`Check ${q.id}`);
    return {
      id: q.id,
      subject: "Biology",
      chapter: CELL,
      topic: topicOf(q.slide),
      slide: q.slide,
      difficulty: q.difficulty as Difficulty,
      question: q.question,
      options: q.options,
      answer: q.answer,
      why: q.why,
      voice,
    };
  })
  .sort((a, b) => lesson.slides.findIndex((s) => s.id === a.slide) - lesson.slides.findIndex((s) => s.id === b.slide));

export const testQuestions: TestQuestion[] = cell;

/** Every chapter we teach, with how many test questions it has. Only Cell has any so far. */
export const testChapters = sample.subjects.map((s) => ({
  subject: s.name,
  chapters: s.chapters.map((c) => ({ title: c.title, count: testQuestions.filter((q) => q.chapter === c.title).length })),
}));

/** None of these has been checked by a teacher yet. */
export const testReviewed = bank.reviewed && [...bank.topic, ...bank.skip].every((q) => q.reviewed);

/** The presenter's sample: a finished Cell test, answers only. */
export const sampleFinished: Finished = {
  ids: sampleTest.responses.map((r) => r.id),
  responses: sampleTest.responses.map(({ choice, seconds, marked }) => ({ choice, seconds, marked })),
};
if (sampleFinished.ids.some((id) => !testQuestions.some((q) => q.id === id))) throw new Error("sample-test.json names a missing question");

/* ---------- The first test, by stage ---------- */
import stageBank from "../content/stage-questions.json" with { type: "json" };

type Draft = { id: string; subject: string; chapter: string; difficulty: string; question: string; options: string[]; answer: number; why: string };

/** Drafts list the right answer first; this moves it, differently for each question. */
function shuffled(q: Draft, j: number): TestQuestion {
  const turn = (j + 1) % q.options.length;
  const options = [...q.options.slice(turn), ...q.options.slice(0, turn)];
  return {
    id: q.id,
    subject: q.subject,
    chapter: q.chapter,
    topic: q.chapter,
    slide: null,
    difficulty: q.difficulty as Difficulty,
    question: q.question,
    options,
    answer: (q.answer - turn + options.length) % options.length,
    why: q.why,
    voice: options.map(() => null),
  };
}

export const STAGES = stageBank.stages.map((s) => ({ id: s.id, name: s.name, who: s.who, plan: s.plan }));
export const STAGE_TAGS = stageBank.tags;

/** Each stage's first test: 5 questions, from our Cell bank or the drafts. */
export const stageTests: Record<string, TestQuestion[]> = Object.fromEntries(
  stageBank.stages.map((s) => [
    s.id,
    s.questions.map((q, j) => {
      if (typeof q !== "string") return shuffled(q, j);
      const found = testQuestions.find((t) => `cell:${t.id}` === q);
      if (!found) throw new Error(`No question ${q}`);
      return found;
    }),
  ]),
);

/** Every question any first test can ask, to read a finished test back. */
export const firstTestQuestions: TestQuestion[] = [...new Map(Object.values(stageTests).flat().map((q) => [q.id, q])).values()];

/** Meera's first test (sample data): her stage, and her taps. */
export const sampleFirst = {
  choice: { stage: sample.firstTest.stage, tags: sample.firstTest.tags as string[] },
  finished: {
    ids: sample.firstTest.responses.map((r) => r.id),
    responses: sample.firstTest.responses.map(({ choice, seconds, marked }) => ({ choice, seconds, marked })),
  } satisfies Finished,
};
if (sampleFirst.finished.ids.join() !== stageTests[sampleFirst.choice.stage].map((q) => q.id).join()) throw new Error("Meera's first test must follow her stage's questions");

/** Meera's last chapter test, scored the same way as the report. Home, Practice and the parent report all use this. */
export const sampleLast = score(
  sampleFinished.ids.map((id) => testQuestions.find((q) => q.id === id)!),
  sampleFinished.responses,
);
