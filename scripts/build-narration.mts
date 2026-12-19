// Builds one narration file for a lesson, plus the start and end of every line.
// Run: npm run narration
//
// The voice is set in lib/tts.ts. Each line is saved in .cache/narration, so only new or
// changed lines use credit.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { PCM_RATE, synthesize, VOICES } from "../lib/tts.ts";
import { toWav } from "./wav.mts";

const LINE_GAP = 0.35; // seconds
const SLIDE_GAP = 0.9;

type Line = { speech: string; subtitle: string };
type Lesson = { slides: { narration: Line[] }[] };

// The Mac voice cannot read Malayalam, so it reads the English subtitles.
const { provider, model, voice } = VOICES.narration;
const standIn = provider === "mac";
const CACHE = ".cache/narration";
const AT_ONCE = 4;
if (provider === "sarvam") process.loadEnvFile(".env.local");

async function makeClip(line: Line): Promise<Buffer> {
  const text = standIn ? line.subtitle : line.speech;
  const key = [provider, model, voice, text].join("|");
  const file = `${CACHE}/${createHash("sha256").update(key).digest("hex").slice(0, 24)}.pcm`;
  if (existsSync(file)) return readFileSync(file);
  const clip = Buffer.from(await new Response(await synthesize("narration", text, "pcm")).arrayBuffer());
  if (!clip.length || clip.length % 2) throw new Error(`Bad audio for: ${text}`);
  mkdirSync(CACHE, { recursive: true });
  writeFileSync(file, clip);
  return clip;
}

const silence = (seconds: number) => Buffer.alloc(Math.round(seconds * PCM_RATE) * 2);

const lesson: Lesson = JSON.parse(readFileSync("content/cell-lesson.json", "utf8"));
const parts: Buffer[] = [];
const lines: { slide: number; line: number; start: number; end: number }[] = [];
let bytes = 0;

const add = (part: Buffer) => {
  parts.push(part);
  bytes += part.length;
};
const now = () => Number((bytes / 2 / PCM_RATE).toFixed(3));

// Make every clip first, a few at a time, then join them in order.
const clips = new Map<Line, Buffer>();
const queue = lesson.slides.flatMap((s) => s.narration);
await Promise.all(
  Array.from({ length: AT_ONCE }, async () => {
    for (let line = queue.shift(); line; line = queue.shift()) clips.set(line, await makeClip(line));
  }),
);

for (const [s, slide] of lesson.slides.entries()) {
  for (const [l, line] of slide.narration.entries()) {
    const start = now();
    add(clips.get(line)!);
    lines.push({ slide: s, line: l, start, end: now() });
    add(silence(l === slide.narration.length - 1 ? SLIDE_GAP : LINE_GAP));
  }
}

mkdirSync("public/audio/cell", { recursive: true });
writeFileSync("public/audio/cell/narration.wav", toWav(Buffer.concat(parts), PCM_RATE));
writeFileSync(
  "content/cell-timings.json",
  JSON.stringify({ voice: standIn ? "placeholder" : voice, duration: now(), lines }, null, 2) + "\n",
);
console.log(`${lines.length} lines, ${now().toFixed(1)} seconds`);
