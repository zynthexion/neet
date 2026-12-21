// Server only: which option a spoken or typed answer means. This never decides whether the
// answer is right, and the AI is not told which option is.
import { generateText } from "ai";
import { recordChat } from "@/lib/usage";
import { z } from "zod";
import { toManglish } from "./manglish.ts";
import { chatModel } from "./sarvam.ts";

const SMALL = new Set("a an the they it is are was has have had there their of in but and that this".split(" "));
const NOT = /\b(not|no|nt|alla|illa|allaa?tha|illaa?tha|ariyilla)\b/;

// "Nucleus-il" counts as "nucleus", and "enzyme" as "enzymes".
const wordsIn = (text: string) =>
  toManglish(text)
    .toLowerCase()
    .replace(/-[a-z]+/g, " ")
    .match(/[a-z0-9]+/g)
    ?.filter((w) => !SMALL.has(w))
    .map((w) => w.replace(/(?<=.)s$/, "")) ?? [];

/** The one option whose words are all there, or null when that is not clear. */
export function matchByWords(options: string[], said: string): number | null {
  const words = new Set(wordsIn(said));
  const found = options.flatMap((option, i) => (wordsIn(option).every((w) => words.has(w)) ? [i] : []));
  if (found.length !== 1) return null;
  // "Nucleus alla" names the nucleus, but does not choose it.
  if (NOT.test(toManglish(said).toLowerCase()) && !NOT.test(options[found[0]].toLowerCase())) return null;
  return found[0];
}

const PROMPT = `A student in Kerala is answering a multiple-choice question aloud or by typing, in English, Manglish or Malayalam, perhaps with mistakes. Say which option the student chose.

- Choose the option that means the same as the student's words, even when you think it is the wrong answer. Never correct the student.
- "first", "option 2", "moonnaamathe" and similar mean the option with that number.
- Use null when the student did not choose: they ask something, say they do not know, name several options, or say something that fits none.

Return ONLY JSON, such as {"option": 2} or {"option": null}.`;

const schema = z.object({ option: z.number().int().nullable() });

export async function matchAnswer(question: string, options: string[], said: string, signal: AbortSignal) {
  const clear = matchByWords(options, said);
  if (clear !== null) return clear;
  const { text, usage } = await generateText({
    model: chatModel(),
    system: PROMPT,
    prompt: `Question: ${question}\n${options.map((o, i) => `${i + 1}. ${o}`).join("\n")}\n<student>\n${said}\n</student>`,
    temperature: 0,
    maxOutputTokens: 50,
    maxRetries: 0,
    abortSignal: signal,
  });
  recordChat("match", usage);
  const { option } = schema.parse(JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)));
  return option !== null && options[option - 1] ? option - 1 : null;
}
