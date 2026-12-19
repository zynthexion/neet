// Builds one narration file for a lesson, plus the start and end of every line.
// Run: npm run narration
//
// The voice is a free stand-in: the Mac's built-in `say` reading the English
// subtitles. To use the real voice, replace makeClip() and set VOICE.
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const VOICE = "placeholder";
const RATE = 22050; // samples per second, 16-bit mono
const LINE_GAP = 0.35; // seconds
const SLIDE_GAP = 0.9;

type Line = { speech: string; subtitle: string };
type Lesson = { slides: { narration: Line[] }[] };

const tmp = mkdtempSync(join(tmpdir(), "narration-"));

/** Returns raw 16-bit mono samples for one line. */
function makeClip(line: Line): Buffer {
  const file = join(tmp, "clip.wav");
  execFileSync("say", [
    "-v", "Rishi",
    "-o", file,
    "--file-format=WAVE",
    `--data-format=LEI16@${RATE}`,
    line.subtitle,
  ]);
  return wavSamples(readFileSync(file));
}

function wavSamples(wav: Buffer): Buffer {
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

function toWav(samples: Buffer): Buffer {
  const head = Buffer.alloc(44);
  head.write("RIFF", 0);
  head.writeUInt32LE(36 + samples.length, 4);
  head.write("WAVEfmt ", 8);
  head.writeUInt32LE(16, 16);
  head.writeUInt16LE(1, 20); // PCM
  head.writeUInt16LE(1, 22); // mono
  head.writeUInt32LE(RATE, 24);
  head.writeUInt32LE(RATE * 2, 28);
  head.writeUInt16LE(2, 32);
  head.writeUInt16LE(16, 34);
  head.write("data", 36);
  head.writeUInt32LE(samples.length, 40);
  return Buffer.concat([head, samples]);
}

const silence = (seconds: number) => Buffer.alloc(Math.round(seconds * RATE) * 2);

const lesson: Lesson = JSON.parse(readFileSync("content/cell-lesson.json", "utf8"));
const parts: Buffer[] = [];
const lines: { slide: number; line: number; start: number; end: number }[] = [];
let bytes = 0;

const add = (part: Buffer) => {
  parts.push(part);
  bytes += part.length;
};
const now = () => Number((bytes / 2 / RATE).toFixed(3));

try {
  lesson.slides.forEach((slide, s) => {
    slide.narration.forEach((line, l) => {
      const start = now();
      add(makeClip(line));
      lines.push({ slide: s, line: l, start, end: now() });
      add(silence(l === slide.narration.length - 1 ? SLIDE_GAP : LINE_GAP));
    });
  });
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

mkdirSync("public/audio/cell", { recursive: true });
writeFileSync("public/audio/cell/narration.wav", toWav(Buffer.concat(parts)));
writeFileSync(
  "content/cell-timings.json",
  JSON.stringify({ voice: VOICE, duration: now(), lines }, null, 2) + "\n",
);
console.log(`${lines.length} lines, ${now().toFixed(1)} seconds`);
