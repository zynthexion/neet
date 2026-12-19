// Builds one narration file for a lesson, plus the start and end of every line.
// Run: npm run narration
//
// The voice is set in lib/tts.ts. A paid voice costs credit every time this runs.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { PCM_RATE, synthesize, VOICES } from "../lib/tts.ts";
import { toWav } from "./wav.mts";

const LINE_GAP = 0.35; // seconds
const SLIDE_GAP = 0.9;

type Line = { speech: string; subtitle: string };
type Lesson = { slides: { narration: Line[] }[] };

// The Mac voice cannot read Malayalam, so it reads the English subtitles.
const standIn = VOICES.narration.provider === "mac";

async function makeClip(line: Line): Promise<Buffer> {
  const audio = await synthesize("narration", standIn ? line.subtitle : line.speech, "pcm");
  return Buffer.from(await new Response(audio).arrayBuffer());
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

for (const [s, slide] of lesson.slides.entries()) {
  for (const [l, line] of slide.narration.entries()) {
    const start = now();
    add(await makeClip(line));
    lines.push({ slide: s, line: l, start, end: now() });
    add(silence(l === slide.narration.length - 1 ? SLIDE_GAP : LINE_GAP));
  }
}

mkdirSync("public/audio/cell", { recursive: true });
writeFileSync("public/audio/cell/narration.wav", toWav(Buffer.concat(parts), PCM_RATE));
writeFileSync(
  "content/cell-timings.json",
  JSON.stringify({ voice: standIn ? "placeholder" : VOICES.narration.voice, duration: now(), lines }, null, 2) + "\n",
);
console.log(`${lines.length} lines, ${now().toFixed(1)} seconds`);
