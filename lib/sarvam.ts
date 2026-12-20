// Server only: the Sarvam chat model, for the Cell tutor and for reading numericals.
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";

// Sarvam says this model always runs with reasoning off.
const MODEL = "sarvam-105b-conversations";

export function chatModel() {
  const apiKey = process.env.SARVAM_API_KEY;
  if (!apiKey) throw new Error("SARVAM_API_KEY is not set in .env.local");
  const sarvam = createOpenAICompatible({
    name: "sarvam",
    baseURL: "https://api.sarvam.ai/v2",
    apiKey,
    headers: { "api-subscription-key": apiKey },
  });
  return sarvam(MODEL);
}
