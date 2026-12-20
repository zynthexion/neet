import type { Timings } from "./lesson.ts";

/** A mark as written in the lesson file. `on` and `to` are exact words from a point. */
export type MarkCue = {
  type: string; // underline, circle, box, highlight, write or arrow
  on?: string;
  to?: string; // arrow: from the handwritten note to these words
  text?: string; // write: the handwritten note, one per slide
  point?: number; // which point, when the same words are in more than one
  line: number; // drawn when this narration line...
  word: string; // ...reaches this word
  nudge?: number; // seconds later, or earlier if negative
};

/** A mark ready to draw. `at` is seconds into the narration. */
export type Mark = { at: number } & (
  | { type: "underline" | "circle" | "box" | "highlight"; point: number; words: string }
  | { type: "arrow"; point: number; words: string }
  | { type: "write"; text: string }
);

type Source = { id: string; points: string[]; narration: { speech: string }[]; marks: MarkCue[] };

/**
 * Works out when each mark is drawn, from how far through its line the word comes. It is
 * an estimate, but it follows the narration if that is recorded again.
 * Throws on a mistake in the lesson file, so a bad mark stops the build.
 */
export function resolveMarks(slide: Source, slideIndex: number, timings: Timings): Mark[] {
  const marks = slide.marks.map((cue): Mark => {
    const wrong = (what: string) => new Error(`${slide.id}, ${cue.type} mark: ${what}`);
    const speech = slide.narration[cue.line - 1]?.speech;
    const time = timings.lines.find((l) => l.slide === slideIndex && l.line === cue.line - 1);
    if (!speech || !time) throw wrong(`there is no line ${cue.line}`);
    const place = speech.indexOf(cue.word);
    if (place === -1) throw wrong(`"${cue.word}" is not in line ${cue.line}`);
    const at = time.start + (place / speech.length) * (time.end - time.start) + (cue.nudge ?? 0);

    if (cue.type === "write") {
      if (!cue.text) throw wrong("it has no text");
      return { type: "write", text: cue.text, at };
    }
    const words = (cue.type === "arrow" ? cue.to : cue.on) ?? "";
    const point = cue.point ? cue.point - 1 : slide.points.findIndex((p) => p.includes(words));
    if (!words || !slide.points[point]?.includes(words)) throw wrong(`"${words}" is not on the slide`);
    switch (cue.type) {
      case "underline":
      case "circle":
      case "box":
      case "highlight":
      case "arrow":
        return { type: cue.type, point, words, at };
      default:
        throw wrong("unknown type");
    }
  });
  const notes = marks.filter((m) => m.type === "write").length;
  if (notes > 1) throw new Error(`${slide.id}: only one handwritten note fits on a slide`);
  if (!notes && marks.some((m) => m.type === "arrow")) throw new Error(`${slide.id}: an arrow needs a note`);
  return marks;
}
