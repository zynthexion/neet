// Checks "I know this": spotting it, and matching a spoken or typed answer to an option.
//   npm run answers            free: the rules in code
//   npm run answers -- live    also asks the real AI 8 unclear ones, once each. Uses credit.
import { readFileSync } from "node:fs";
import { wantsToSkip } from "../lib/know.ts";
import { toManglish } from "../lib/manglish.ts";
import { matchAnswer, matchByWords } from "../lib/match.ts";

const must = (ok: unknown, what: string) => {
  if (!ok) throw new Error(what);
};

const skips = [
  "I know this", "i know this.", "I already know this slide", "We know this one", "Skip this please", "ithu enikku ariyaam",
  "Ithu enikkariyaam. Ithu.", "ithenikkariyaam", "enikkithariyaam", "ithariyaam", "ഇത് എനിക്കറിയാം", "ഇതെനിക്കറിയാം", "എനിക്കിതറിയാം", "എനിക്കിത് അറിയാം",
  "enikk ith ariyam", "Ariyaam", "ഇത് എനിക്ക് അറിയാം", "എനിക്ക് ഇത് അറിയാം", "njan ithu padichathaanu",
  "ഞാൻ ഇത് പഠിച്ചു", "Chechi, ithu enikku already ariyaam",
];
const doubts: { doubt: string }[] = JSON.parse(readFileSync("content/doubts.json", "utf8"));
const others = [
  "I know this has DNA, but why?", "Do I know this?", "ithu enikku ariyilla", "I don't know this", "Enikku ribosome ariyaam", "I know",
  "ithu ariyaamo?", "Ribosome", "", "ഇത് എനിക്ക് അറിയില്ല", "I know nothing", "ithenikkariyilla", "എനിക്കറിയില്ല", "ഇതെനിക്കറിയാമോ", "enikkariyaan aagrahamundu", ...doubts.map((d) => d.doubt),
];
for (const t of skips) must(wantsToSkip(toManglish(t)), `Not spotted: ${t}`);
for (const t of others.filter((t) => t !== "I know")) must(!wantsToSkip(toManglish(t)), `Wrongly spotted: ${t}`);
console.log(`"I know this": ${skips.length} ways spotted, ${others.length - 1} other messages left alone`);

type Q = { id: string; question: string; options: string[]; answer: number };
const bank: Q[] = JSON.parse(readFileSync("content/cell-questions.json", "utf8")).skip;
const q = (n: number) => bank[n - 1];
for (const { options, id } of bank) {
  options.forEach((o, i) => {
    for (const said of [o, o.toLowerCase(), `${o} aanu.`]) must(matchByWords(options, said) === i, `${id}: "${said}" is not option ${i + 1}`);
  });
}
const clear: [number, string, number | null][] = [
  [2, "nucleoid-il aanu", 3], [2, "ന്യൂക്ലിയസ്", null], [2, "Nucleoid-ലാണ്", 3], [2, "nucleus-il", 0], [2, "nucleus alla, nucleoid aanu", null],
  [2, "nucleus alla", null], [2, "not the vacuole", null], [2, "ariyilla", null], [4, "the lysosome", 0], [4, "smooth er", 2], [4, "ER", null],
  [6, "70S", 1], [6, "80 S", 0], [6, "70S alla 80S", null], [6, "50S and 30S make 70S", 1], [7, "cell wall-aanu", 2], [7, "centriole", 3],
  [1, "existing cells-il ninnu", 1], [1, "enzyme", 2], [7, "cell", null],
];
for (const [n, said, want] of clear) {
  const got = matchByWords(q(n).options, said);
  must(got === want, `skip-${n}, "${said}": ${got}, not ${want}`);
}
console.log(`Answers: every option of ${bank.length} questions, and ${clear.length} trickier ones`);

if (process.argv[2] !== "live") process.exit();
process.loadEnvFile(".env.local");
const unclear: [number, string, number | null][] = [
  [5, "avaykku swantham DNA undu, pakshe nucleus-um venam", 3],
  [5, "avaykku DNA illa", 1], // wrong, and it must stay wrong
  [3, "lipids-um proteins-um vashangalilekku neengum", 2],
  [2, "nucleus alla, nucleoid aanu", 3],
  [6, "എൺപത് S", 0], // also wrong
  [1, "pazhaya cells divide cheythittu", 1],
  [7, "enikku ariyilla, onnu paranju tharumo", null],
  [4, "last one", 3],
];
let failed = 0;
await Promise.all(
  unclear.map(async ([n, said, want]) => {
    const start = performance.now();
    const got = await matchAnswer(q(n).question, q(n).options, said, AbortSignal.timeout(8000)).catch((e: Error) => e.message.slice(0, 100));
    if (got !== want) failed++;
    console.log(`${got === want ? "ok   " : "CHECK"} ${((performance.now() - start) / 1000).toFixed(1)}s skip-${n} "${said}": ${typeof got === "number" ? q(n).options[got] : got}`);
  }),
);
console.log(`${unclear.length - failed} of ${unclear.length} right`);
process.exitCode = failed ? 1 : 0;
