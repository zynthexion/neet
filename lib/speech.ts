// Server only: voice through Sarvam. Uses the streaming version, which starts in under
// a second. The plain version took over 6 seconds for one sentence.
import { createHash } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { Voice } from "@/lib/doubt";

/** Change the voice here. Samples are made in test-results/voices. */
const SPEAKER = "gokul_ta_narration";
const MODEL = "bulbul:v4-flash";
const SECONDS_PER_CHARACTER = 0.079; // measured, used until the real length is known

const CACHE = join(process.cwd(), ".cache", "speech");

// Text waiting to be spoken, by ID. The browser only ever gets the ID, so it cannot ask
// for other text and run up the bill. Kept on globalThis because each route has its own
// copy of this module.
const store = globalThis as { speechTexts?: Map<string, string> };
const texts = (store.speechTexts ??= new Map());

/** Makes `speech` available at /api/speech/[id]. Nothing is paid for until it is played. */
export function offerVoice(speech: string): Voice {
  const id = createHash("sha256").update(`${MODEL}|${SPEAKER}|${speech}`).digest("hex").slice(0, 24);
  texts.set(id, speech);
  return { id, seconds: speech.length * SECONDS_PER_CHARACTER };
}

/** MP3 audio for an offered answer, or null if the ID is unknown. */
export async function speak(id: string): Promise<Uint8Array<ArrayBuffer> | ReadableStream<Uint8Array> | null> {
  if (!/^[0-9a-f]{24}$/.test(id)) return null;
  const file = join(CACHE, `${id}.mp3`);
  const saved = await readFile(file).catch(() => null);
  if (saved) return new Uint8Array(saved);

  const text = texts.get(id);
  if (!text) return null;

  const response = await fetch("https://api.sarvam.ai/text-to-speech/stream", {
    method: "POST",
    headers: {
      "api-subscription-key": process.env.SARVAM_API_KEY ?? "",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      text,
      language_code: "ml-IN",
      model: MODEL,
      speaker: SPEAKER,
      output_audio_codec: "mp3",
      speech_sample_rate: 24000,
    }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok || !response.body) throw new Error(`Voice failed (${response.status})`);

  // One copy plays now. The other is saved, even if the student stops listening.
  const [toBrowser, toCache] = response.body.tee();
  save(file, toCache).catch((e: Error) => console.error(`Voice not saved: ${e.message}`));
  return toBrowser;
}

async function save(file: string, stream: ReadableStream<Uint8Array>) {
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  await mkdir(CACHE, { recursive: true });
  // Rename at the end, so a half-written file is never played.
  const partial = `${file}.${process.hrtime.bigint()}.tmp`;
  await writeFile(partial, bytes);
  await rename(partial, file);
}

// Words it might otherwise mishear. Sarvam takes up to 50.
const KEY_TERMS = [
  "cell", "ribosome", "membrane", "double membrane", "mitochondria", "chloroplast", "nucleus",
  "nucleoid", "nuclear envelope", "prokaryotic", "eukaryotic", "lysosome", "suicidal bag",
  "vacuole", "tonoplast", "Golgi apparatus", "endoplasmic reticulum", "rough ER", "smooth ER",
  "endomembrane system", "plasma membrane", "fluid mosaic model", "phospholipid bilayer",
  "plastid", "centriole", "centrosome", "cell wall", "cellulose", "cristae", "matrix", "stroma",
  "thylakoid", "ATP", "DNA", "RNA", "rRNA", "70S", "80S", "50S", "30S", "60S", "40S",
  "Svedberg unit", "semi-autonomous", "organelle", "powerhouse",
];

/** Turns a recording into text: Malayalam in Malayalam script, English in English letters. */
export async function transcribe(recording: Blob, signal: AbortSignal): Promise<string> {
  const form = new FormData();
  // Browsers say "audio/webm;codecs=opus". Sarvam only accepts the short form.
  const type = recording.type.split(";")[0];
  form.append("file", new Blob([recording], { type }), `doubt.${type.split("/")[1]}`);
  form.append("model", "saaras:v4");
  form.append("mode", "codemix");
  form.append("language_code", "ml-IN");
  form.append("keyterms", JSON.stringify(KEY_TERMS));

  const response = await fetch("https://api.sarvam.ai/speech-to-text", {
    method: "POST",
    headers: { "api-subscription-key": process.env.SARVAM_API_KEY ?? "" },
    body: form,
    signal,
  });
  if (!response.ok) {
    const reason = (await response.text()).slice(0, 300);
    throw new Error(`Listening failed (${response.status}): ${reason}`);
  }
  const { transcript } = (await response.json()) as { transcript?: string };
  return transcript?.trim() ?? "";
}
