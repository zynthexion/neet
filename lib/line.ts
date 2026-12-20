// Server only: things the Doubt helper says that were written and recorded in advance.
import { toManglish } from "./manglish.ts";
import { audioId } from "./tts.ts";

/** Where each set of recordings is kept, inside public/. */
export const AUDIO = { questions: "audio/cell/questions", saved: "audio/saved" };

/** `seconds` is an estimate, used until the real length is known. */
export type Spoken = { src: string; seconds: number };

/** Manglish for the screen, and its recording. */
export type Line = Spoken & { display: string };

// Measured with the current answer voice.
export const secondsToSay = (speech: string) => speech.length * 0.079;

export const toLine = (set: keyof typeof AUDIO, speech: string): Line => ({
  display: toManglish(speech),
  src: `/${AUDIO[set]}/${audioId("answer", speech)}.mp3`,
  seconds: secondsToSay(speech),
});
