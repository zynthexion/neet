// Server only: solves straight-line motion with constant acceleration, and writes the board
// and the spoken words. No model is involved, so the numbers are always worked out here.
import notes from "../content/motion.json" with { type: "json" };
import { calculate, checkWorking, round } from "./calculator.ts";
import type { Board } from "./doubt.ts";

export type Quantity = "u" | "v" | "a" | "s" | "t";
export type Unit = keyof typeof UNITS;
export type Given = { symbol: Quantity; value: number; unit: Unit };

export const UNITS = {
  "m/s": { measures: "speed", factor: "", times: 1, say: "metre per second" },
  "km/h": { measures: "speed", factor: " × 1000 ÷ 3600", times: 1000 / 3600, say: "kilometre per hour" },
  "m/s²": { measures: "acceleration", factor: "", times: 1, say: "metre per second squared" },
  m: { measures: "distance", factor: "", times: 1, say: "metre" },
  km: { measures: "distance", factor: " × 1000", times: 1000, say: "kilometre" },
  cm: { measures: "distance", factor: " ÷ 100", times: 0.01, say: "centimetre" },
  s: { measures: "time", factor: "", times: 1, say: "second" },
  min: { measures: "time", factor: " × 60", times: 60, say: "minute" },
  h: { measures: "time", factor: " × 3600", times: 3600, say: "hour" },
} as const;

export const MEASURES = { u: "speed", v: "speed", a: "acceleration", s: "distance", t: "time" } as const;
const SI = { u: "m/s", v: "m/s", a: "m/s²", s: "m", t: "s" } as const;

type Rule = { find: Quantity; formula: string; sum: string };
const rule = (find: Quantity, formula: string, sum: string): Rule => ({ find, formula, sum });

const AVERAGE = "s = ½(u + v)t";
const SQUARES = "v² = u² + 2as";
const FROM_U = "s = ut + ½at²";
const FROM_V = "s = vt - ½at²";
const SPEED = "v = u + at";

// For each three known values, how to find the other two. Square roots take the positive
// value, because the object never turns back.
const RULES: Record<string, Rule[]> = {
  uvt: [rule("a", SPEED, "(v - u) ÷ t"), rule("s", AVERAGE, "½ × (u + v) × t")],
  uva: [rule("t", SPEED, "(v - u) ÷ a"), rule("s", SQUARES, "(v² - u²) ÷ (2 × a)")],
  uvs: [rule("a", SQUARES, "(v² - u²) ÷ (2 × s)"), rule("t", AVERAGE, "2 × s ÷ (u + v)")],
  uat: [rule("v", SPEED, "u + a × t"), rule("s", FROM_U, "u × t + ½ × a × t²")],
  uas: [rule("v", SQUARES, "√(u² + 2 × a × s)"), rule("t", AVERAGE, "2 × s ÷ (u + v)")],
  ust: [rule("a", FROM_U, "2 × (s - u × t) ÷ t²"), rule("v", AVERAGE, "2 × s ÷ t - u")],
  vat: [rule("u", SPEED, "v - a × t"), rule("s", FROM_V, "v × t - ½ × a × t²")],
  vas: [rule("u", SQUARES, "√(v² - 2 × a × s)"), rule("t", AVERAGE, "2 × s ÷ (u + v)")],
  vst: [rule("u", AVERAGE, "2 × s ÷ t - v"), rule("a", FROM_V, "2 × (v × t - s) ÷ t²")],
  ast: [rule("u", FROM_U, "(s - ½ × a × t²) ÷ t"), rule("v", FROM_V, "(s + ½ × a × t²) ÷ t")],
};

/** The sums are fine, but the question does not describe something we can explain. */
export class NoSolution extends Error {}

const isRounded = (n: number) => Math.abs(n - round(n)) > 1e-9 * Math.max(1, Math.abs(n));
const inSum = (n: number) => (n < 0 ? `(${n})` : String(n));
const fill = (text: string, values: Record<string, string>) => text.replace(/\{(\w+)\}/g, (_, key) => values[key]);

const saidAs = (n: number, unit: Unit) => {
  const words = `${String(round(n)).replace("-", "minus ")} ${UNITS[unit].say}`;
  return isRounded(n) ? fill(notes.speech.about, { value: words }) : words;
};

export type Solved = { board: Board; speech: string; values: Record<Quantity, number> };

/** Throws NoSolution if the values are impossible, or the object would turn back. */
export function solve(given: Given[], find: Quantity[]): Solved {
  const known: Partial<Record<Quantity, number>> = {};
  const steps: string[] = [];
  const exact: string[] = []; // the same steps with nothing rounded, for the calculator
  const speech: string[] = [];

  // How each value looks in the working: as the student gave it, or rounded if worked out.
  const shown: Partial<Record<Quantity, number>> = {};

  const add = (symbol: Quantity, shownSum: string, exactSum: string, value: number) => {
    const end = `${isRounded(value) ? "≈" : "="} ${round(value)} ${SI[symbol]}`;
    steps.push(`${symbol} = ${shownSum} ${end}`);
    exact.push(`${symbol} = ${exactSum} ${end}`);
    shown[symbol] = round(value);
    // Someone may try the sum as written, so rounding must not make it look wrong.
    if (Math.abs(work(shownSum) - value) > 0.02 * Math.max(1, Math.abs(value))) {
      throw new NoSolution("Rounding would make the working look wrong");
    }
  };

  for (const { symbol, value, unit } of given) {
    if (UNITS[unit].measures !== MEASURES[symbol]) throw new NoSolution(`${symbol} cannot be in ${unit}`);
    known[symbol] = value * UNITS[unit].times;
    shown[symbol] = known[symbol];
    if (!UNITS[unit].factor || !value) continue;
    const sum = `${inSum(value)}${UNITS[unit].factor}`;
    add(symbol, sum, sum, known[symbol]);
    speech.push(fill(notes.speech.convert, { from: saidAs(value, unit), to: saidAs(known[symbol], SI[symbol]) }));
  }
  if (known.u === 0) speech.push(notes.speech.rest);
  if (known.v === 0) speech.push(notes.speech.stop);
  if (known.a === undefined) speech.push(notes.speech.assume);

  const key = (["u", "v", "a", "s", "t"] as const).filter((q) => known[q] !== undefined).join("");
  const rules = RULES[key];
  if (!rules) throw new NoSolution(`Needs exactly three values, got "${key}"`);

  const formula: string[] = [];
  // Show only what was asked, and anything needed to get there.
  const needed = (r: Rule) => find.includes(r.find) || (find.includes(rules[1].find) && rules[1].sum.includes(r.find));
  for (const r of rules) {
    const { find: symbol, formula: name, sum } = r;
    // Letters become numbers: "(v - u) ÷ t" is "(0 - 20) ÷ 5".
    const write = (from: typeof known) => sum.replace(/[uvast]/g, (q) => inSum(from[q as Quantity]!));
    const value = work(write(known));
    if (needed(r)) {
      add(symbol, write(shown), write(known), value);
      if (!formula.includes(name)) formula.push(name);
      speech.push(fill(notes.speech[symbol], { value: saidAs(value, SI[symbol]) }));
      if (symbol === "a" && value < 0) speech.push(notes.speech.falling);
    }
    known[symbol] = value;
  }

  const values = known as Record<Quantity, number>;
  const { u, v, a, s, t } = values;
  if (u < 0 || v < 0 || s <= 0 || t <= 0) throw new NoSolution("It would have to turn back, or go back in time");
  if (Object.values(values).some((n) => n && (Math.abs(n) > 1e7 || Math.abs(round(n) / n - 1) > 0.005))) {
    throw new NoSolution("Too large or too small to show clearly");
  }

  const result = find
    .map((q) => `${notes.names[q]} ${isRounded(values[q]) ? "≈ " : ""}${round(values[q])} ${SI[q]}`)
    .map((r, i) => (i ? r[0].toLowerCase() + r.slice(1) : r))
    .join(", ");
  checkWorking(exact, result);

  const title =
    a === 0 ? "Steady speed" : v === 0 ? "Braking to a stop" : a < 0 ? "Slowing down" : u === 0 ? "Starting from rest" : "Speeding up";
  return {
    board: {
      title,
      given: given.map((g) => `${g.symbol} = ${g.value} ${g.unit}`),
      formula,
      steps,
      result,
    },
    speech: speech.join(" "),
    values,
  };
}

function work(sum: string) {
  try {
    // Clears the last-digit noise of decimals: 0.1 + 0.2 is 0.3.
    return Number(calculate(sum).toPrecision(13));
  } catch {
    throw new NoSolution("No real answer"); // such as the root of a negative number
  }
}
