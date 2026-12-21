// Server only. Counts what the AI services are used for, for Jino's usage bar (?cost=1).
// Numbers only: never the student's words, the recording or a key.
import type { LanguageModelUsage } from "ai";
import { RATES } from "./ai-rates";

type Totals = {
  since: number;
  chat: { calls: number; input: number; output: number };
  voice: { calls: number; chars: number };
  listening: { calls: number; seconds: number };
};

const fresh = (): Totals => ({
  since: Date.now(),
  chat: { calls: 0, input: 0, output: 0 },
  voice: { calls: 0, chars: 0 },
  listening: { calls: 0, seconds: 0 },
});

// On globalThis, so the counts survive a reload of this file while developing.
const store = globalThis as typeof globalThis & { __aiUsage?: Totals };
const totals = () => (store.__aiUsage ??= fresh());
const n = (x: number) => Math.round(x).toLocaleString("en-IN");

export function recordChat(task: "doubt" | "numerical" | "match", usage: LanguageModelUsage) {
  const input = usage.inputTokens ?? 0;
  const output = usage.outputTokens ?? 0;
  const { chat } = totals();
  chat.calls++;
  chat.input += input;
  chat.output += output;
  console.log(`[usage] ${task}: ${n(input)} in + ${n(output)} out tokens`);
}

export function recordVoice(chars: number) {
  const { voice } = totals();
  voice.calls++;
  voice.chars += chars;
  console.log(`[usage] voice: ${n(chars)} characters`);
}

export function recordListening(seconds: number) {
  const { listening } = totals();
  listening.calls++;
  listening.seconds += seconds;
  console.log(`[usage] listening: ${seconds.toFixed(1)} s`);
}

export function resetUsage() {
  store.__aiUsage = fresh();
}

/** The counts, and a rupee cost for each part whose price is filled in. */
export function usageNow() {
  const t = totals();
  const price = (rate: number | null, amount: number) => (rate === null ? null : rate * amount);
  const costs = {
    chatInput: price(RATES.chatInputPer1kTokens, t.chat.input / 1000),
    chatOutput: price(RATES.chatOutputPer1kTokens, t.chat.output / 1000),
    voice: price(RATES.voicePer10kChars, t.voice.chars / 10_000),
    listening: price(RATES.listeningPerHour, t.listening.seconds / 3600),
  };
  const known = Object.values(costs).filter((c): c is number => c !== null);
  return {
    ...t,
    cost: known.length ? known.reduce((a, b) => a + b, 0) : null,
    ratesSet: known.length,
    ratesTotal: Object.keys(costs).length,
  };
}

export type Usage = ReturnType<typeof usageNow>;
