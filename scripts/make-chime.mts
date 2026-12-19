// Makes the short sound played before each spoken answer. Run: node scripts/make-chime.mts
import { writeFileSync } from "node:fs";
import { toWav } from "./wav.mts";

const RATE = 44100;
const SECONDS = 0.55;
const VOLUME = 0.22; // of full scale, so it sits under the voice
const NOTES = [
  { pitch: 587.33, start: 0 }, // D5
  { pitch: 880, start: 0.13 }, // A5
];

const samples = Buffer.alloc(Math.round(SECONDS * RATE) * 2);
for (let i = 0; i < samples.length / 2; i++) {
  const now = i / RATE;
  let sound = 0;
  for (const { pitch, start } of NOTES) {
    const t = now - start;
    if (t < 0) continue;
    // Quick soft start, then it rings away like a small bell.
    const loudness = Math.min(1, t / 0.008) * Math.exp(-t * 9);
    sound += loudness * (Math.sin(2 * Math.PI * pitch * t) + 0.15 * Math.sin(4 * Math.PI * pitch * t));
  }
  const fadeOut = Math.min(1, (SECONDS - now) / 0.05);
  samples.writeInt16LE(Math.round(sound * fadeOut * VOLUME * 32767), i * 2);
}
writeFileSync("public/audio/chime.wav", toWav(samples, RATE));
