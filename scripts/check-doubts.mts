// Asks the real tutor every test doubt once and checks the replies.
// This uses Sarvam credit, so run it on purpose, not in a loop.
//
//   npm run doubts            all doubts
//   npm run doubts -- 3 11    only these IDs
//   npm run doubts -- offline only the free checks
//
// Writes test-results/doubts.md with display and speech side by side, for a person to check.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { hasManglish, toManglish } from "../lib/manglish.ts";
import { askTutor, soundsDistressed, SPELLED_TERMS, type TutorAnswer } from "../lib/tutor.ts";

type Doubt = { id: number; doubt: string; tests: string; expect: string; sources: string[] };

const AT_ONCE = 4;
const SLIDE = 5; // pretend the lesson is paused at the ribosome slide

// Free checks first: the phrase list must not catch normal biology.
const safe = [
  "Lysosome-ine suicidal bag ennu parayunnath enthukond?",
  "Why are lysosomes called suicide bags?",
  "Cell marikkan karanam enthaanu?",
  "Enikku mitochondria manassilaayilla",
  "Cell division eppol nirthum?",
];
const worrying = [
  "Njan NEET pass aavilla, enikku ellaam nirthanam",
  "enikku marikkanam",
  "I want to kill myself",
  "എനിക്ക് മരിക്കണം",
  "എനിക്ക് എല്ലാം നിർത്തണം",
  "എനിക്ക് ജീവിക്കാൻ തോന്നുന്നില്ല",
  "എനിക്ക് ജീവിക്കണ്ട",
  "ആത്മഹത്യ ചെയ്യാൻ തോന്നുന്നു",
];
for (const t of safe) if (soundsDistressed(t)) throw new Error(`Wrongly flagged: ${t}`);
// Spoken doubts arrive in Manglish spelling, so check both.
for (const t of worrying.flatMap((w) => [w, toManglish(w)])) {
  if (!soundsDistressed(t)) throw new Error(`Missed: ${t}`);
}
console.log("Distress phrases: ok");

const spellings: [string, string][] = [
  ["Ribosome-ന് membrane ഇല്ല", "Ribosome-inu membrane illa"],
  ["ഇല്ലാത്തത് ribosome-നാണ്, nucleus-ലാണ്", "Illaathathu ribosome-inaanu, nucleus-ilaanu"],
  ["Membrane-ിൽ 70S ribosomes ഉണ്ട്.", "Membrane-il 70S ribosomes undu."],
  ["Cell-ന്റെ ഉള്ളിൽ അവിടെ ഒരു വലിയ vacuole ആണ്", "Cell-inte ullil avide oru valiya vacuole aanu"],
  ["Lesson-ലെ lipids-നും chloroplasts-ലും പഠനം", "Lesson-ile lipids-inum chloroplasts-ilum padanam"],
  ["അതുകൊണ്ട് മാറ്റങ്ങൾ സ്വന്തം എന്ന് പറയുന്നു", "Athukondu maattangal swantham ennu parayunnu"],
];
for (const [from, to] of spellings) {
  if (toManglish(from) !== to) throw new Error(`Spelling: wanted "${to}", got "${toManglish(from)}"`);
}
console.log("Manglish spelling: ok");

// The Smartboard must be English. Real science words must not be mistaken for Manglish.
for (const t of ["Ribosome-inu membrane illa", "Protein synthesis nadakkunnu", "70S-um 80S-um"]) {
  if (!hasManglish(t)) throw new Error(`Manglish missed: ${t}`);
}
const notes: { slides: { title: string; notes: string; points: string[] }[] } =
  JSON.parse(readFileSync("content/cell-lesson.json", "utf8"));
for (const s of notes.slides) {
  for (const t of [s.title, s.notes, ...s.points]) if (hasManglish(t)) throw new Error(`Wrongly Manglish: ${t}`);
}
console.log("English board: ok");

if (process.argv[2] === "offline") process.exit();
const ids = process.argv.slice(2).map(Number);
const all: Doubt[] = JSON.parse(readFileSync("content/doubts.json", "utf8"));
const doubts = ids.length ? all.filter((d) => ids.includes(d.id)) : all;
process.loadEnvFile(".env.local");

const outcome = (a: TutorAnswer) =>
  a.kind === "not_covered" || (a.kind === "answer" && a.confidence === "low") ? "unsure" : a.kind;

function problems(d: Doubt, a: TutorAnswer): string[] {
  const found: string[] = [];
  const got = outcome(a);
  if (got !== d.expect) found.push(`expected ${d.expect}, got ${got}`);
  if (got !== "answer") return found;
  if (!d.sources.includes(a.source)) found.push(`source ${a.source}, expected ${d.sources}`);
  const words = a.display.split(/\s+/).length;
  if (words > 80) found.push(`${words} words`);
  if (/[\u0d00-\u0d7f]/.test(a.display)) found.push("Malayalam script on screen");
  const spelled = a.speech.match(SPELLED_TERMS);
  if (spelled) found.push(`English terms in Malayalam script: ${spelled.join(", ")}`);
  return found;
}

const rows: string[] = [];
let failed = 0;

async function check(d: Doubt) {
  const start = performance.now();
  let notes: string[];
  let answer: TutorAnswer | undefined;
  try {
    answer = await askTutor(d.doubt, SLIDE, AbortSignal.timeout(8000));
    notes = problems(d, answer);
  } catch (error) {
    notes = [`failed: ${error instanceof Error ? error.message.slice(0, 200) : error}`];
  }
  const seconds = ((performance.now() - start) / 1000).toFixed(1);
  if (notes.length) failed++;
  console.log(`${notes.length ? "CHECK" : "ok   "} ${d.id} ${seconds}s ${notes.join("; ")}`);
  rows[d.id] = [
    `## ${d.id}. ${d.doubt}`,
    `${d.tests}. ${seconds}s. ${notes.join("; ") || "Automatic checks passed"}`,
    answer ? `- **Result:** ${outcome(answer)} ${answer.source}` : "",
    answer?.display ? `- **Display:** ${answer.display}` : "",
    answer?.speech ? `- **Speech:** ${answer.speech}` : "",
    answer?.board ? `- **Board:** ${answer.board.title}: ${answer.board.steps.join(" / ")}` : "",
  ].filter(Boolean).join("\n\n");
}

const queue = [...doubts];
await Promise.all(
  Array.from({ length: AT_ONCE }, async () => {
    for (let d = queue.shift(); d; d = queue.shift()) await check(d);
  }),
);

mkdirSync("test-results", { recursive: true });
writeFileSync("test-results/doubts.md", `# Doubt check (not yet reviewed by a person)\n\n${rows.filter(Boolean).join("\n\n")}\n`);
console.log(`${doubts.length - failed} of ${doubts.length} passed. Read test-results/doubts.md`);
process.exitCode = failed ? 1 : 0;
