// Checks the chapter-test scoring with made-up answers. No browser, no network.
import assert from "node:assert/strict";
import { percent, score, type Difficulty, type Response, type TestQuestion } from "../lib/test.ts";
import { TIME_BANDS } from "../lib/test-config.ts";

const q = (i: number, topic = "t1", difficulty: Difficulty = "easy"): TestQuestion => ({
  id: `q${i}`, subject: "Biology", chapter: "Cell", topic, slide: `cell-${(i % 3) + 1}`, difficulty,
  question: "?", options: ["a", "b", "c", "d"], answer: 0, why: "", voice: [null, null, null, null],
});
const right = (seconds = 30): Response => ({ choice: 0, seconds, marked: false });
const wrong = (seconds = 30): Response => ({ choice: 1, seconds, marked: false });
const skip = (): Response => ({ choice: null, seconds: 5, marked: false });

// The case Jino gave: 16 questions, 2 correct, 11 wrong, 3 unattempted.
const sixteen = Array.from({ length: 16 }, (_, i) => q(i));
const s = score(sixteen, [right(), right(), ...Array.from({ length: 11 }, () => wrong()), skip(), skip(), skip()]);
assert.equal(s.marks, -3);
assert.equal(s.marksLost, 11);
assert.equal(s.attempted, 13);
assert.equal(s.total, 16);
assert.equal(percent(s.accuracy), "15%");
assert.equal(s.maxMarks, 64);
console.log("16 questions, 2 right, 11 wrong, 3 left: -3 marks, 11 lost to wrong answers, 15% accuracy, 13 of 16 attempted");

const all = score(sixteen.slice(0, 5), Array.from({ length: 5 }, () => right()));
assert.equal(all.marks, 20);
assert.equal(percent(all.accuracy), "100%");
assert.equal(all.next.length, 0);
const none = score(sixteen.slice(0, 4), Array.from({ length: 4 }, skip));
assert.equal(none.marks, 0);
assert.equal(none.accuracy, null);
assert.equal(percent(none.accuracy), "—");
console.log("all right: full marks, nothing to revise; none attempted: 0 marks, accuracy shows a dash");

// Time bands at their edges, split by right and wrong; unattempted questions are left out.
const edges = score(sixteen.slice(0, 5), [
  right(TIME_BANDS.fast - 1), right(TIME_BANDS.fast), wrong(TIME_BANDS.ideal), wrong(TIME_BANDS.ideal + 1), skip(),
]);
assert.deepEqual(edges.time, { fast: { correct: 1, wrong: 0 }, ideal: { correct: 1, wrong: 1 }, over: { correct: 0, wrong: 1 } });
assert.equal(edges.seconds, TIME_BANDS.fast - 1 + TIME_BANDS.fast + TIME_BANDS.ideal + TIME_BANDS.ideal + 1 + 5);
console.log(`time bands: under ${TIME_BANDS.fast} s too fast, up to ${TIME_BANDS.ideal} s ideal, then overtime`);

// Enough questions, difficulty, and the weakest topics.
const mixed = [q(0, "a", "easy"), q(1, "a", "medium"), q(2, "a", "hard"), q(3, "b", "hard"), q(4, "b", "easy"), q(5, "c", "easy")];
const m = score(mixed, [right(), wrong(), skip(), wrong(), wrong(), right()], (id) => `Topic ${id}`);
assert.deepEqual(m.topics.map((t) => [t.name, t.enough]), [["Topic a", true], ["Topic b", false], ["Topic c", false]]);
assert.deepEqual(m.byDifficulty.hard, { correct: 0, wrong: 1, unattempted: 1 });
assert.deepEqual(m.next.map((n) => n.topic), ["Topic b", "Topic a"]);
console.log("3 or more questions to judge a topic; difficulty split; weakest topics first, and only ones with a miss");
console.log("PASS test scoring");
