// Works out sums written the way they look on the board: "½ × (-4) × 5²".
// The app's own arithmetic: no model, and no eval().

export function calculate(sum: string): number {
  const text = sum.replace(/−/g, "-").replace(/\s+/g, "");
  let i = 0;
  const fail = () => new Error(`Cannot work out "${sum}"`);
  if (/[\d.]\s+[\d.]/.test(sum)) throw fail(); // "2 3" is not 23
  const take = (...signs: string[]) => (signs.includes(text[i]) ? text[i++] : null);

  function addition(): number {
    let total = multiplication();
    for (let sign = take("+", "-"); sign; sign = take("+", "-")) {
      const next = multiplication();
      total = sign === "+" ? total + next : total - next;
    }
    return total;
  }
  function multiplication(): number {
    let total = signed();
    for (let sign = take("×", "*", "÷", "/"); sign; sign = take("×", "*", "÷", "/")) {
      const next = signed();
      total = sign === "×" || sign === "*" ? total * next : total / next;
    }
    return total;
  }
  // A minus covers the power after it, so -5² is -25. (-5)² is 25.
  function signed(): number {
    return take("-") ? -signed() : power();
  }
  function power(): number {
    const base = value();
    const raised = take("²", "³");
    return raised === "²" ? base ** 2 : raised === "³" ? base ** 3 : base;
  }
  function value(): number {
    if (take("½")) return 0.5;
    if (take("√")) return Math.sqrt(value());
    if (take("(")) {
      const inside = addition();
      if (!take(")")) throw fail();
      return inside;
    }
    const number = text.slice(i).match(/^\d+(\.\d+)?/)?.[0];
    if (!number) throw fail();
    i += number.length;
    return Number(number);
  }

  const answer = addition();
  if (i < text.length || !Number.isFinite(answer)) throw fail();
  return answer;
}

const close = (a: number, b: number) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a));

/** To two decimals, the way results are written. */
export const round = (n: number) => Number(n.toFixed(2)) || 0; // never -0

/**
 * Checks a line such as "a = (0 - 20) ÷ 5 = -4 m/s²" and returns its value. Throws if it
 * is wrong. A rounded result is written with ≈, as in "a = (0 - 25) ÷ 6 ≈ -4.17 m/s²".
 */
export function checkStep(step: string): number {
  const parts = step.split(/[=≈]/);
  const rounded = step.includes("≈");
  const written = parts.at(-1)!.trim().replace(/−/g, "-").match(/^-?\d+(\.\d+)?/)?.[0];
  if (parts.length !== 3 || !written) throw new Error(`Write it as "name = sum = value unit": ${step}`);
  const answer = calculate(parts[1]);
  if (!close(rounded ? round(answer) : answer, Number(written))) throw new Error(`Wrong result in "${step}": it should be ${answer}`);
  return answer;
}

/** Checks every step, and that each number in the result was worked out in one of them. */
export function checkWorking(steps: string[], result: string) {
  const values = steps.map(checkStep);
  // Not the 2 of a unit such as m/s², which is written ², and not a digit inside a word.
  for (const n of result.replace(/−/g, "-").match(/(?<![\w.])-?\d+(\.\d+)?/g) ?? []) {
    if (!values.some((v) => close(v, Number(n)) || (result.includes(`≈ ${n}`) && round(v) === Number(n)))) throw new Error(`${n} in the result is not in the working`);
  }
}
