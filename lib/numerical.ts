// Server only: motion numericals. The AI only reads the question: which value is which, and
// what is asked. Its reading is checked against the student's own words, then
// lib/motion.ts does all the arithmetic.
import { generateText } from "ai";
import { recordChat } from "@/lib/usage";
import { z } from "zod";
import { toManglish } from "./manglish.ts";
import { MEASURES, NoSolution, solve, UNITS, type Given, type Quantity, type Solved, type Unit } from "./motion.ts";
import { chatModel } from "./sarvam.ts";

const PROMPT = `You read Physics numericals for Kerala students. They write in English, Manglish or Malayalam, with typos. You do NOT solve them. You only say what is given and what is asked.

The only type you accept: one object moving in a straight line with constant acceleration.
- u: velocity at the start
- v: velocity at the end
- a: acceleration. Negative if the object is braking, slowing down, decelerating or retarding.
- s: distance or displacement
- t: time

Rules
- "given": every value in the question, with the number and unit exactly as the student wrote them. Never convert a unit. Never calculate. Units: km/h, m/s, m/s², m, km, cm, s, min, h.
- If it starts from rest ("rest-il ninnu", "start cheythu"), add u = 0 m/s. If it stops at the end ("nilkkunnu", "nirthi", "comes to rest"), add v = 0 m/s. Add nothing else that the student did not write.
- "find": the letters asked for, in the order asked. "Vegam" or "speed" at the end is v. "Dooram" is s. "Samayam" or "ethra neram" is t.
- "kind": "motion" for this type. "other" for anything else: force, energy, falling or thrown objects, two objects, circular motion, a change of direction, or a question that is not a numerical. Then leave given and find empty.

Return ONLY a JSON object, with no text around it.

"60 km/h-il pokunna bus 4 s kondu nilkkunnu. Retardation ethra?"
{"kind":"motion","given":[{"symbol":"u","value":60,"unit":"km/h"},{"symbol":"v","value":0,"unit":"m/s"},{"symbol":"t","value":4,"unit":"s"}],"find":["a"]}

"A bike starts from rest and accelerates at 3 m/s² for 8 s. How far does it go and how fast is it moving?"
{"kind":"motion","given":[{"symbol":"u","value":0,"unit":"m/s"},{"symbol":"a","value":3,"unit":"m/s²"},{"symbol":"t","value":8,"unit":"s"}],"find":["s","v"]}

"A 2 kg ball is pushed with 10 N. What is its acceleration in m/s²?"
{"kind":"other","given":[],"find":[]}`;

const symbol = z.enum(["u", "v", "a", "s", "t"]);
const readingSchema = z.object({
  kind: z.enum(["motion", "other"]),
  given: z.array(
    z.object({ symbol, value: z.number(), unit: z.enum(Object.keys(UNITS) as [Unit, ...Unit[]]) }),
  ),
  find: z.array(symbol),
});
export type Reading = z.infer<typeof readingSchema>;

// What the student wrote, read by code. Malayalam script arrives as Manglish spelling.
const KM = "(?:kms?|kilomet(?:er|re)s?|kilomee?tt?[ae]r(?:il)?|ki\\.?\\s?mee\\.?)";
const M = "(?:m|met(?:er|re)s?|mee?tt?[ae]r(?:il)?)";
const S = "(?:s|secs?|seconds?|sekk?[ae]n[dt][a-z]*)";
const H = "(?:h|hrs?|hours?|manikk?oor[a-z]*|avar(?:il)?)";
const PER = "\\s*(?:\\/|\\bper\\b|\\bper)\\s*";
const PATTERNS: [Unit, string][] = [
  ["km/h", `${KM}${PER}${H}|kmph|kph|kmh`],
  ["m/s²", `${M}${PER}${S}(?:²|\\s*(?:squared?|skwayar)|${PER}${S})|ms⁻²`],
  ["m/s", `${M}${PER}${S}|mps|ms⁻¹`],
  ["km", KM],
  ["cm", "(?:cms?|centimet(?:er|re)s?)"],
  ["m", M],
  ["min", "(?:mins?|minutes?|minitt?[a-z]*)"],
  ["h", H],
  ["s", S],
];
const UNIT = new RegExp(`^\\s*(?:${PATTERNS.map(([, p]) => `(${p})`).join("|")})(?![a-z0-9²/^])`);

type Written = { value: number; unit: Unit | null; at: number };

const tidy = (question: string) =>
  toManglish(question)
    .toLowerCase()
    .replace(/[−–]/g, "-")
    // One way of writing powers, so the 2 of "m/s2" is not taken for a value.
    .replace(/\^?-\s?([12])\b(?<=\bms\^?-\s?[12])/g, (_, n) => (n === "2" ? "⁻²" : "⁻¹"))
    .replace(/\^2/g, "²")
    .replace(/(\/\s*s(?:ec)?)2\b/g, "$1²")
    .replace(/(\d),(?=\d{2,3}\b)/g, "$1")
    .replace(/\bminus\s+(?=\d)/g, "-")
    // "Manikkooril 72 kilometre" is 72 km/h.
    .replace(new RegExp(`\\b(?:oru )?manikk?ooril\\s+(\\d+(?:\\.\\d+)?)\\s*${KM}\\b`, "g"), "$1 km/h");

/** Every number in the question, with the unit written after it. */
export function writtenValues(question: string): Written[] {
  const text = tidy(question);
  const found: Written[] = [];
  for (const match of text.matchAll(/(?<![a-z0-9.])\d+(?:\.\d+)?/g)) {
    const at = match.index;
    const unit = text.slice(at + match[0].length).match(UNIT);
    const index = unit ? unit.slice(1).findIndex(Boolean) : -1;
    const negative = /(?:^|[\s(=:])-$/.test(text.slice(0, at));
    found.push({ value: Number(match[0]) * (negative ? -1 : 1), unit: index < 0 ? null : PATTERNS[index][0], at });
    // "0 to 60 km/h": the first number shares the unit of the second.
    const before = found.at(-2);
    const last = found.at(-1)!;
    if (before && !before.unit && last.unit && /^\d+(?:\.\d+)?\s*(?:-|to|muthal)\s*$/.test(text.slice(before.at, at))) {
      before.unit = last.unit;
      last.value = Math.abs(last.value);
    }
  }
  return found;
}

/** True for a question with a speed or an acceleration in it. "70S" is not one. */
export const isNumerical = (question: string) =>
  writtenValues(question).some((w) => w.unit && ["speed", "acceleration"].includes(UNITS[w.unit].measures));

const SLOWING = /decel|retard|brak|brek|slow|kuray|kurach|mandan/;
const SPEEDING = /speeds? up|increas|koodu|kootti|koott/;
const STOPS = /stop|halt|nilk|ninn|nirth|nirutt|(?:comes?|came|brought|coming) to (?:a )?rest|rest-ilek/;
const STARTS = /from rest|rest-il ninn|start|thudang|stationary|standing|at rest|nishchal/;
const ASKS: Partial<Record<Quantity, RegExp>> = {
  a: /accel|aaksil|thwaran|decel|retard/,
  s: /distance|disttans|displacement|dooram|doorath|how far|how long is/,
  t: /\btime\b|samayam|neram|how long|ethra sec/,
  v: /veloc|speed|vega|how fast/,
  u: /veloc|speed|vega|how fast/,
};

/** What is wrong with the AI's reading, or null. Everything in it must be in the student's words. */
export function problemWith(question: string, { given, find }: Reading): string | null {
  const text = tidy(question);
  const written = writtenValues(question);
  const left = [...written];
  const places: Partial<Record<Quantity, number>> = {};

  for (const g of given) {
    if (UNITS[g.unit].measures !== MEASURES[g.symbol]) return `${g.symbol} cannot be in ${g.unit}`;
    const sameSize = (w: Written) => w.unit === g.unit && Math.abs(w.value) === Math.abs(g.value);
    // Both speeds can be the same number, so take them in the order they were written.
    const match = left.findIndex(sameSize);
    if (match >= 0) {
      const [w] = left.splice(match, 1);
      places[g.symbol] = w.at;
      const wantsMinus = w.value < 0 || (g.symbol === "a" && SLOWING.test(text));
      if (g.value && wantsMinus !== g.value < 0) return `the sign of ${g.symbol} is wrong`;
    } else if (g.value === 0 && g.symbol === "v" && STOPS.test(text)) {
      // It stops, so v = 0.
    } else if (g.value === 0 && g.symbol === "u" && STARTS.test(text)) {
      // It starts from rest, so u = 0.
    } else {
      return `${g.symbol} = ${g.value} ${g.unit} is not in the question`;
    }
  }
  if (left.length) return `${left[0].value} ${left[0].unit ?? ""} was left out`;

  const symbols = given.map((g) => g.symbol);
  if (new Set(symbols).size !== symbols.length) return "a letter was given twice";
  if (symbols.length !== 3) return "three values are needed";
  if (!find.length || new Set(find).size !== find.length) return "it is not clear what to find";
  if (find.some((q) => symbols.includes(q))) return "find lists a value that is already given";

  // Two speeds: the first one written is the start, unless the words say otherwise.
  if (places.u !== undefined && places.v !== undefined) {
    const [first, second] = [places.u, places.v].sort((x, y) => x - y);
    const from = (at: number, end: number) =>
      /\bfrom\s+(?:a speed of\s+)?$/.test(text.slice(0, at)) || /ninn|muthal/.test(text.slice(at, end));
    const start = from(second, text.length) && !from(first, second) ? second : first;
    if (places.u !== start) return "u and v are the wrong way round";
    const [u, v] = (["u", "v"] as const).map((q) => {
      const g = given.find((g) => g.symbol === q)!;
      return g.value * UNITS[g.unit].times;
    });
    if ((SLOWING.test(text) && v > u) || (SPEEDING.test(text) && !SLOWING.test(text) && v < u)) return "u and v do not fit the words";
  }

  for (const q of find) if (!ASKS[q]!.test(text)) return `the student did not ask for ${q}`;
  for (const q of ["a", "s", "t"] as const) {
    if (ASKS[q]!.test(text) && !symbols.includes(q) && !find.includes(q)) return `the student also asked for ${q}`;
  }
  return null;
}

/** The AI's reading could not be trusted, even after a second try. */
export class Misread extends Error {}

/** The working and the spoken words, or null when it is not a problem we can solve. */
export async function askNumerical(question: string, signal: AbortSignal): Promise<Solved | null> {
  const model = chatModel();
  let problem: string | null = null;
  for (let tries = 0; tries < 2; tries++) {
    const { text, usage } = await generateText({
      model,
      system: PROMPT,
      prompt: `<question>\n${question}\n</question>${problem ? `\nYour last reply was rejected: ${problem}. Read it again.` : ""}`,
      temperature: 0,
      maxOutputTokens: 400,
      maxRetries: 0,
      abortSignal: signal,
    });
    recordChat("numerical", usage);
    const reading = parse(text);
    if (!reading) {
      problem = "it was not the JSON asked for";
      continue;
    }
    if (reading.kind === "other") return null;
    problem = problemWith(question, reading);
    if (problem) continue;
    try {
      return solve(reading.given as Given[], reading.find);
    } catch (error) {
      if (error instanceof NoSolution) return null;
      throw error;
    }
  }
  throw new Misread(problem ?? "");
}

function parse(raw: string): Reading | null {
  try {
    return readingSchema.parse(JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1)));
  } catch {
    return null;
  }
}
