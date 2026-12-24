// Server only: the spoken version of an answer. Paid audio is saved and reused.
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { secondsToSay, type Spoken } from "@/lib/line";
import { audioId, synthesize } from "@/lib/tts";

// On Vercel the project folder is read-only: keep voices in the temporary folder there.
const CACHE = process.env.VERCEL ? join(tmpdir(), "speech") : join(process.cwd(), ".cache", "speech");

// Text waiting to be spoken, by ID. The browser only ever gets the ID, so it cannot ask
// for other text and run up the bill. Kept on globalThis because each route has its own
// copy of this module.
const store = globalThis as { speechTexts?: Map<string, string> };
const texts = (store.speechTexts ??= new Map());

/** Makes `speech` available at /api/speech/[id]. Nothing is paid for until it is played. */
export function offerVoice(speech: string): Spoken {
  const id = audioId("answer", speech);
  texts.set(id, speech);
  return { src: `/api/speech/${id}`, seconds: secondsToSay(speech) };
}

/** MP3 audio for an offered answer, or null if the ID is unknown. */
export async function speak(id: string): Promise<Uint8Array<ArrayBuffer> | ReadableStream<Uint8Array> | null> {
  if (!/^[0-9a-f]{24}$/.test(id)) return null;
  const file = join(CACHE, `${id}.mp3`);
  const saved = await readFile(file).catch(() => null);
  if (saved) return new Uint8Array(saved);

  const text = texts.get(id);
  if (!text) return null;

  // One copy plays now. The other is saved, even if the student stops listening.
  const [toBrowser, toCache] = (await synthesize("answer", text, "mp3")).tee();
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
