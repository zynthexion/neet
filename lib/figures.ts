import { readFileSync } from "node:fs";
import path from "node:path";
import { resolveDiagrams, type DiagramCue, type PartCue } from "./marks.ts";
import type { Timings } from "./lesson.ts";

// Our own drawings, read once on the server and put inline so cues can light a part by its id.
// The same reader as the lesson page's, kept apart so the lesson code is untouched.
const svgs = new Map<string, string>();
function svg(name: string) {
  if (!svgs.has(name)) {
    let text = "";
    try {
      text = readFileSync(path.join(process.cwd(), "public", "diagrams", `${name}.svg`), "utf8").replace(/<!--[\s\S]*?-->\n?/g, "");
    } catch {}
    svgs.set(name, text);
  }
  return svgs.get(name)!;
}

type WithDiagrams = Parameters<typeof resolveDiagrams>[0] & { diagrams?: DiagramCue[]; parts?: PartCue[] };

/** A slide's diagrams with their times and markup, or undefined for a slide without one. */
export function figure(slide: WithDiagrams, i: number, timings: Timings) {
  if (!slide.diagrams?.length) return undefined;
  const times = resolveDiagrams(slide, i, timings, svg);
  const names = [...new Set(times.diagrams.map((d) => d.name))];
  return { ...times, svgs: Object.fromEntries(names.map((n) => [n, svg(n)])) };
}
