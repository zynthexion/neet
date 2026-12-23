// Server only: the chapter-test questions, built from our question banks.
import bank from "../content/cell-questions.json" with { type: "json" };
import lesson from "../content/cell-lesson.json" with { type: "json" };
import sample from "../content/sample.json" with { type: "json" };
import sampleTest from "../content/sample-test.json" with { type: "json" };
import topics from "../content/test-topics.json" with { type: "json" };
import { toLine } from "./line.ts";
import type { Difficulty, Finished, TestQuestion } from "./test.ts";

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
