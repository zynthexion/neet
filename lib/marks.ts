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

type Cue = { line: number; word: string; nudge?: number };

/** Seconds into the narration when `cue.word` is said in line `cue.line`. */
function cueTime(
  slide: Pick<Source, "narration">,
  slideIndex: number,
  timings: Timings,
  cue: Cue,
  wrong: (what: string) => Error,
) {
  const speech = slide.narration[cue.line - 1]?.speech;
  const time = timings.lines.find((l) => l.slide === slideIndex && l.line === cue.line - 1);
  if (!speech || !time) throw wrong(`there is no line ${cue.line}`);
  const place = speech.indexOf(cue.word);
  if (place === -1) throw wrong(`"${cue.word}" is not in line ${cue.line}`);
  return time.start + (place / speech.length) * (time.end - time.start) + (cue.nudge ?? 0);
}

/**
 * Works out when each mark is drawn, from how far through its line the word comes. It is
 * an estimate, but it follows the narration if that is recorded again.
 * Throws on a mistake in the lesson file, so a bad mark stops the build.
 */
export function resolveMarks(slide: Source, slideIndex: number, timings: Timings): Mark[] {
  const marks = slide.marks.map((cue): Mark => {
    const wrong = (what: string) => new Error(`${slide.id}, ${cue.type} mark: ${what}`);
    const at = cueTime(slide, slideIndex, timings, cue, wrong);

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

/** A diagram as written in the lesson file: shown from a word (or from the start, with no line). */
export type DiagramCue = { name: string; line?: number; word?: string; nudge?: number };
/** A part of a diagram, by its id in the SVG, lit when the narration reaches a word. */
export type PartCue = { part: string } & Cue;

/** What the player gets. Times are seconds into the narration. */
export type SlideDiagrams = {
  diagrams: { name: string; at: number }[];
  parts: { id: string; at: number }[];
};

/**
 * Times for a slide's diagrams and lit parts. `svg(name)` gives a diagram's markup, so a part
 * that is not in the diagram on screen at its time stops the build, like a bad mark.
 */
export function resolveDiagrams(
  slide: { id: string; narration: { speech: string }[]; diagrams?: DiagramCue[]; parts?: PartCue[] },
  slideIndex: number,
  timings: Timings,
  svg: (name: string) => string,
): SlideDiagrams {
  const start = timings.lines.find((l) => l.slide === slideIndex)?.start ?? 0;
  const diagrams = (slide.diagrams ?? []).map((cue) => {
    const wrong = (what: string) => new Error(`${slide.id}, diagram ${cue.name}: ${what}`);
    if (!svg(cue.name)) throw wrong("there is no such diagram");
    const at = cue.line ? cueTime(slide, slideIndex, timings, cue as Cue, wrong) : start;
    return { name: cue.name, at };
  });
  if (diagrams.some((d, i) => i && d.at <= diagrams[i - 1].at)) throw new Error(`${slide.id}: diagrams out of order`);
  const parts = (slide.parts ?? []).map((cue) => {
    const wrong = (what: string) => new Error(`${slide.id}, part ${cue.part}: ${what}`);
    const at = cueTime(slide, slideIndex, timings, cue, wrong);
    const shown = diagrams.findLast((d) => d.at <= at);
    if (!shown) throw wrong("no diagram is showing yet");
    if (!svg(shown.name).includes(` id="${cue.part}"`)) throw wrong(`not in ${shown.name}`);
    return { id: cue.part, at };
  });
  return { diagrams, parts };
}
