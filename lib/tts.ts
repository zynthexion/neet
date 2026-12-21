// Server only: all text-to-speech. The narration script also imports this file, so it
// uses no "@/" paths.
import { recordVoice } from "./usage";
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";

type Setting = {
  provider: keyof typeof PROVIDERS;
  voice: string;
  model: string;
  /** Sarvam only. Normal is pace 1, pitch 0, loudness 1. */
  tone?: { pace: number; pitch: number; loudness: number };
};
type Format = "mp3" | "pcm";
type Audio = ReadableStream<Uint8Array<ArrayBuffer>>;

const ISHITA: Setting = {
  provider: "sarvam",
  voice: "ishita_hi_edtech",
  model: "bulbul:v4-flash",
  tone: { pace: 1.2, pitch: 0.1, loudness: 1.6 },
};

/** Who speaks. Change a voice or its provider here. */
export const VOICES: Record<"narration" | "answer", Setting> = {
  // Sarvam for now. ElevenLabs (voice QddF6FE7j4ZjMcrHQ2BK) is to be tried later.
  // For a free stand-in: { provider: "mac", voice: "Rishi", model: "say" }
  narration: ISHITA,
  answer: ISHITA,
};

/** Samples per second for "pcm", which is raw 16-bit mono. */
export const PCM_RATE = 22050;

const PROVIDERS = { mac, sarvam };

/** Speaks `text` in the voice set for this use. The audio arrives as it is made. */
export function synthesize(use: keyof typeof VOICES, text: string, format: Format): Promise<Audio> {
  const setting = VOICES[use];
  return PROVIDERS[setting.provider](setting, text, format);
}

/** Names saved audio. The voice and its tone are part of it, so changing them never replays the old one. */
export function audioId(use: keyof typeof VOICES, text: string) {
  const { provider, model, voice, tone } = VOICES[use];
  return createHash("sha256").update([provider, model, voice, JSON.stringify(tone), text].join("|")).digest("hex").slice(0, 24);
}

/** The streaming version starts in under a second. The plain one took over 6. */
async function sarvam({ voice, model, tone }: Setting, text: string, format: Format): Promise<Audio> {
  const response = await fetch("https://api.sarvam.ai/text-to-speech/stream", {
    method: "POST",
    headers: {
      "api-subscription-key": process.env.SARVAM_API_KEY ?? "",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      text,
      language_code: "ml-IN",
      model,
      speaker: voice,
      ...tone,
      output_audio_codec: format === "pcm" ? "linear16" : "mp3",
      speech_sample_rate: format === "pcm" ? PCM_RATE : 24000,
    }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok || !response.body) throw new Error(`Voice failed (${response.status})`);
  recordVoice(text.length);
  return response.body;
}

/** Reads English only, and works only on a Mac. */
async function mac({ voice }: Setting, text: string, format: Format): Promise<Audio> {
  if (format !== "pcm") throw new Error("The Mac voice only makes pcm");
  const folder = await mkdtemp(join(tmpdir(), "say-"));
  try {
    const file = join(folder, "clip.wav");
    await promisify(execFile)("say", [
      "-v", voice,
      "-o", file,
      "--file-format=WAVE",
      `--data-format=LEI16@${PCM_RATE}`,
      text,
    ]);
    return new Blob([wavSamples(await readFile(file))]).stream();
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}

function wavSamples(wav: Buffer<ArrayBuffer>) {
  let pos = 12;
  while (pos + 8 <= wav.length) {
    const size = wav.readUInt32LE(pos + 4);
    if (wav.toString("ascii", pos, pos + 4) === "data") {
      return wav.subarray(pos + 8, pos + 8 + size);
    }
    pos += 8 + size + (size % 2);
  }
  throw new Error("No audio data in clip");
}
