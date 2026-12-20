// Free checks of the saved answers: the calculator, and that only the right doubt gets one.
// Run: npm run saved
import { existsSync, readFileSync } from "node:fs";
import { calculate, checkStep, checkWorking } from "../lib/calculator.ts";
import { findSaved, savedReply } from "../lib/saved.ts";

const same = (got: unknown, want: unknown, what: string) => {
  if (got !== want) throw new Error(`${what}: wanted ${want}, got ${got}`);
};
const refuses = (run: () => unknown, what: string) => {
  try {
    run();
  } catch {
    return;
  }
  throw new Error(`Not caught: ${what}`);
};

const sums: [string, number][] = [
  ["72 × 1000 ÷ 3600", 20], ["(0 - 20) ÷ 5", -4], ["20 × 5 + ½ × (-4) × 5²", 50],
  ["2 + 3 × 4", 14], ["(2 + 3) × 4", 20], ["20 ÷ 2 ÷ 5", 2], ["10 - 4 - 3", 3], ["-5²", -25], ["(-5)²", 25],
  ["1.5 × 2³", 12], ["2 × -3", -6],
];
for (const [sum, want] of sums) same(calculate(sum), want, sum);
for (const bad of ["", "2 +", "(2 + 3", "2 3", "5 ÷ 0", "2a", "process.exit()"]) refuses(() => calculate(bad), bad);
refuses(() => checkStep("a = (0 - 20) ÷ 5 = 4 m/s²"), "a lost minus sign");
refuses(() => checkStep("s = 20 × 5 = 101 m"), "a wrong result");
refuses(() => checkWorking(["s = 20 × 5 = 100 m"], "Distance 50 m"), "a result that is not in the working");
console.log("Calculator: ok");

type Entry = { id: string; doubt: string; also: string[] };
const entries: Entry[] = JSON.parse(readFileSync("content/saved-answers.json", "utf8"));
for (const e of entries) {
  for (const t of [e.doubt, ...e.also]) {
    for (const way of [t, t.toUpperCase(), ` ${t.replace(/[-?.,]/g, " ")} `]) same(findSaved(way)?.id, e.id, way);
  }
  const reply = savedReply(findSaved(e.doubt)!);
  if (reply.kind !== "answer" || /[\u0d00-\u0d7f]/.test(JSON.stringify(reply))) throw new Error(`${e.id}: bad reply`);
  if (!existsSync(`public${reply.voice.src}`)) throw new Error(`${e.id} has no voice. Run: npm run saved-audio`);
}
same(findSaved("72 kilometers per hour-il pokunna oru car brake cheythu 5 seconds kondu nilkkunnu. Acceleration-um distance-um ethra?")?.id, "physics-1", "spoken units");
same(findSaved("റൈബോസോം")?.id, undefined, "one word");

const physics = entries.find((e) => e.id === "physics-1")!.doubt;
const different = [
  ...["90", "7.2", "27", "-72", "7 2", "172", "720"].map((n) => physics.replace("72", n)),
  ...["15 s", "0.5 s", "5 minutes", "5 m"].map((t) => physics.replace("5 s", t)),
  physics.replace("km/h", "m/s"), physics.replace("Acceleration-um distance-um", "Acceleration"),
  "Mitochondria-inu double membrane undallo, alle?", "Ribosome-inu double membrane illallo, alle?",
  "Lysosome-inu membrane undo?", "What is 60S and 40S?", "70S and 50S ribosomes, what do S and the numbers mean?",
  "Plant cell entha?", "", "?",
];
for (const t of different) if (findSaved(t)) throw new Error(`Wrongly matched: ${t}`);
console.log(`Saved answers: ${entries.length} found in every wording, ${different.length} near misses refused`);
