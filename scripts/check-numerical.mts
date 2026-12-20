// Checks the Physics numericals.
//   npm run numerical            free: the solver and the checks on the AI's reading
//   npm run numerical -- live    also asks the real AI 12 questions once. Uses credit.
import { readFileSync } from "node:fs";
import { calculate } from "../lib/calculator.ts";
import { NoSolution, solve, type Given, type Quantity } from "../lib/motion.ts";
import { askNumerical, isNumerical, Misread, problemWith, writtenValues, type Reading } from "../lib/numerical.ts";

const SI = { u: "m/s", v: "m/s", a: "m/s²", s: "m", t: "s" } as const;
const ORDER = ["u", "v", "a", "s", "t"] as const;
const near = (a: number, b: number) => Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(b));
const must = (ok: unknown, what: string) => {
  if (!ok) throw new Error(what);
};

// 1. Every combination of three values, against a simulation that moves in small steps.
let solved = 0;
for (const u of [0, 3, 12.5, 20]) {
  for (const a of [-4, -1.5, 0, 0.7, 2, 9]) {
    for (const t of [0.5, 3, 5, 8]) {
      const n = 2000;
      let [v, s] = [u, 0];
      for (let i = 0; i < n; i++) {
        const next = v + (a * t) / n;
        s += ((v + next) / 2) * (t / n);
        v = next;
      }
      if (v < -1e-9 || s <= 0) continue;
      const truth = { u, v: Number(v.toPrecision(10)), a, s: Number(s.toPrecision(10)), t };
      for (let i = 0; i < 5; i++) {
        for (let j = i + 1; j < 5; j++) {
          const find = [ORDER[i], ORDER[j]];
          const given = ORDER.filter((q) => !find.includes(q)).map((q) => ({ symbol: q, value: truth[q], unit: SI[q] }));
          // Speeds that do not change say nothing about time when a is given as 0.
          if (a === 0 && find.join("") === "st") continue;
          let answer;
          try {
            answer = solve(given, find);
          } catch (error) {
            // Rounding in this check can push a speed of exactly 0 just below it.
            if (error instanceof NoSolution && (near(truth.v, 0) || near(truth.u, 0))) continue;
            throw new Error(`${JSON.stringify(given)}: ${error}`);
          }
          for (const q of ORDER) must(Math.abs(answer.values[q] - truth[q]) < 1e-3, `${q} from ${JSON.stringify(given)}: ${answer.values[q]}, not ${truth[q]}`);
          checkWords(answer);
          solved++;
        }
      }
    }
  }
}
console.log(`Solver: ${solved} problems agree with the simulation`);

/** The voice says the same results as the board, and the steps on it add up as written. */
function checkWords({ board, speech }: { board: { steps: string[]; result?: string }; speech: string }) {
  const say: Record<string, string> = { "m/s²": "metre per second squared", "m/s": "metre per second", m: "metre", s: "second" };
  for (const [, n, unit] of board.result!.matchAll(/(-?[\d.]+) (m\/s²|m\/s|m|s)(?=,|$)/g)) {
    must(speech.includes(`${n.replace("-", "minus ")} ${say[unit]} ആണ്`), `"${n} ${unit}" is not said: ${speech}`);
  }
  for (const step of board.steps) {
    const [, sum, shown] = step.split(/ [=≈] /);
    must(Math.abs(calculate(sum) - parseFloat(shown)) <= 0.02 * Math.max(1, Math.abs(parseFloat(shown))), `Looks wrong: ${step}`);
  }
  must(!/undefined|NaN|\{/.test([speech, ...board.steps, board.result].join(" ")), `Unfinished text: ${speech}`);
}

const g = (text: string): Given[] =>
  text.split(", ").map((p) => {
    const [, symbol, value, unit] = p.match(/^(\w) = (-?[\d.]+) (.+)$/)!;
    return { symbol, value: Number(value), unit } as Given;
  });
const reading = (given: string, find: string): Reading => ({ kind: "motion", given: g(given), find: [...find] as Quantity[] });

for (const [given, find, why] of [
  ["u = 10 m/s, a = -4 m/s², s = 50 m", "v", "stops before it gets there"],
  ["u = 10 m/s, a = -4 m/s², t = 5 s", "s", "turns back"],
  ["u = 10 m/s, v = 20 m/s, a = -2 m/s²", "t", "negative time"],
  ["u = 0 m/s, v = 0 m/s, t = 5 s", "s", "never moves"],
  ["u = 10 m/s, v = 10 m/s, a = 0 m/s²", "t", "divides by zero"],
  ["u = 10 m/s, t = 5 s", "a", "too little given"],
]) {
  try {
    solve(g(given), [...find] as Quantity[]);
  } catch (error) {
    if (error instanceof NoSolution) continue;
    throw error;
  }
  throw new Error(`Not refused: ${why}`);
}
console.log("Impossible problems: refused");

// 2. The AI's reading must match the student's words.
const CAR = "72 km/h-il pokunna oru car brake cheythu 5 s kondu nilkkunnu. Acceleration-um distance-um ethra?";
const good: [string, string, string][] = [
  [CAR, "u = 72 km/h, v = 0 m/s, t = 5 s", "as"],
  ["72 കിലോമീറ്റർ പെർ അവറിൽ പോകുന്ന car brake ചെയ്ത് 5 സെക്കൻഡ് കൊണ്ട് നിൽക്കുന്നു. Acceleration എത്ര?", "u = 72 km/h, v = 0 m/s, t = 5 s", "a"],
  ["മണിക്കൂറിൽ 90 കിലോമീറ്റർ വേഗത്തിൽ പോകുന്ന car 6 second കൊണ്ട് നിൽക്കുന്നു. ദൂരം എത്ര?", "u = 90 km/h, v = 0 m/s, t = 6 s", "s"],
  ["A car goes from 0 to 60 km/h in 5 seconds. Find its acceleration.", "u = 0 km/h, v = 60 km/h, t = 5 s", "a"],
  ["A bus starts from rest and accelerates at 2 m/s^2 for 10 sec. How far does it go?", "u = 0 m/s, a = 2 m/s², t = 10 s", "s"],
  ["Car slows down from 30 m/s to 10 m/s over 100 m. Acceleration and time?", "u = 30 m/s, v = 10 m/s, s = 100 m", "at"],
  ["It reaches 30 m/s from 10 m/s in 4 s. Acceleration?", "u = 10 m/s, v = 30 m/s, t = 4 s", "a"],
  ["A train at 20 m/s decelerates at 2 m/s². What distance before it stops?", "u = 20 m/s, v = 0 m/s, a = -2 m/s²", "s"],
  ["20 metre per second-il pokunna car 2 metre per second squared acceleration-il 5 second pokunnu. Final velocity ethra?", "u = 20 m/s, a = 2 m/s², t = 5 s", "v"],
];
for (const [question, given, find] of good) {
  must(isNumerical(question), `Not spotted: ${question}`);
  const problem = problemWith(question, reading(given, find));
  must(!problem, `Wrongly refused (${problem}): ${question}`);
  checkWords(solve(g(given), [...find] as Quantity[]));
}
for (const [text, unit] of [["2 ms-2", "m/s²"], ["2 ms^-2", "m/s²"], ["2 m/s2", "m/s²"], ["20 ms-1", "m/s"], ["2 m/s/s", "m/s²"], ["1,200 m", "m"], ["5 sekkandil", "s"], ["72 kmph", "km/h"], ["72 km/hr", "km/h"]]) {
  const found = writtenValues(text);
  must(found.length === 1 && found[0].unit === unit, `${text}: ${JSON.stringify(found)}`);
}
const bad: [string, string, string, string][] = [
  [CAR, "u = 27 km/h, v = 0 m/s, t = 5 s", "as", "wrong number"],
  [CAR, "u = 72 m/s, v = 0 m/s, t = 5 s", "as", "wrong unit"],
  [CAR, "u = 20 m/s, v = 0 m/s, t = 5 s", "as", "converted by the AI"],
  [CAR, "u = 72 km/h, v = 0 m/s, a = -4 m/s²", "s", "invented value, and 5 s left out"],
  [CAR, "u = 0 m/s, v = 72 km/h, t = 5 s", "as", "starts and ends swapped"],
  [CAR, "u = 72 km/h, v = 0 m/s, t = 5 s", "a", "distance forgotten"],
  [CAR, "u = 72 km/h, v = 0 m/s, t = 5 s", "at", "finds what is given"],
  [CAR, "u = 72 km/h, t = 5 s", "as", "too little given"],
  ["A train at 20 m/s decelerates at 2 m/s². What distance before it stops?", "u = 20 m/s, v = 0 m/s, a = 2 m/s²", "s", "lost minus sign"],
  ["A bus at 5 m/s accelerates at 2 m/s² for 3 s. Final velocity?", "u = 5 m/s, a = -2 m/s², t = 3 s", "v", "added minus sign"],
  ["Car slows down from 30 m/s to 10 m/s over 100 m. Acceleration?", "u = 10 m/s, v = 30 m/s, s = 100 m", "a", "u and v swapped"],
  ["A car at 20 m/s travels for 5 s. Distance?", "u = 20 m/s, v = 0 m/s, t = 5 s", "s", "invented stop"],
  ["A 1000 kg car at 20 m/s stops in 5 s. Acceleration?", "u = 20 m/s, v = 0 m/s, t = 5 s", "a", "a number ignored"],
];
for (const [question, given, find, why] of bad) must(problemWith(question, reading(given, find)), `Not caught: ${why}`);
const doubts: { doubt: string }[] = JSON.parse(readFileSync("content/doubts.json", "utf8"));
for (const t of [...doubts.map((d) => d.doubt), "70S ribosome entha?", "2 membranes undo?"]) must(!isNumerical(t), `Wrongly a numerical: ${t}`);
console.log(`Readings: ${good.length} right ones accepted, ${bad.length} wrong ones refused`);

// 3. The saved answer is what the live one would be, so a fallback never disagrees.
const saved = JSON.parse(readFileSync("content/saved-answers.json", "utf8")).find((s: { id: string }) => s.id === "physics-1");
const live = solve(g("u = 72 km/h, v = 0 m/s, t = 5 s"), ["a", "s"]);
if (JSON.stringify(saved.board) !== JSON.stringify(live.board) || saved.speech !== live.speech) {
  console.log(JSON.stringify(live, null, 2));
  throw new Error("The saved Physics answer differs from the live one above");
}
console.log("Saved Physics answer: same as live");

if (process.argv[2] !== "live") process.exit();
process.loadEnvFile(".env.local");
// The results, or "unsure".
const questions: [string, string][] = [
  [CAR, "Acceleration -4 m/s², distance 50 m"],
  [CAR.replace("72", "90").replace("5 s", "6 s"), "Acceleration ≈ -4.17 m/s², distance 75 m"],
  [good[1][0], "Acceleration -4 m/s²"],
  [good[2][0], "Distance 75 m"],
  [good[3][0], "Acceleration ≈ 3.33 m/s²"],
  ["rest il ninnu start cheytha oru bike 3 m/s2 accelaration il 8 sec odi. final velocity um dooram um ethra", "Final velocity 24 m/s, distance 96 m"],
  [good[5][0], "Acceleration -4 m/s², time 5 s"],
  [good[7][0], "Distance 100 m"],
  ["20 m/s-il pokunna car 2 m/s² acceleration-il 100 m pokaan ethra samayam edukkum?", "Time ≈ 4.14 s"],
  ["72 km/h-il pokunna car brake cheythu nilkkunnu. Acceleration ethra?", "unsure"],
  ["A 1000 kg car moving at 20 m/s stops in 5 s. What force do the brakes apply?", "unsure"],
  ["A ball is thrown up at 20 m/s. How high does it go?", "unsure"],
];
let failed = 0;
const queue = [...questions];
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const [question, want] = next;
      const start = performance.now();
      const got = await askNumerical(question, AbortSignal.timeout(8000)).then(
        (a) => a?.board.result ?? "unsure",
        (e: Error) => (e instanceof Misread ? `unsure` : `failed: ${e.message.slice(0, 120)}`),
      );
      if (got !== want) failed++;
      console.log(`${got === want ? "ok   " : "CHECK"} ${((performance.now() - start) / 1000).toFixed(1)}s ${question}\n      ${got}${got === want ? "" : `   (wanted ${want})`}`);
    }
  }),
);
console.log(`${questions.length - failed} of ${questions.length} right`);
process.exitCode = failed ? 1 : 0;
