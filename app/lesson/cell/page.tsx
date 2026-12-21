import { readFileSync } from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import { LessonPlayer } from "@/components/lesson-player";
import { resolveDiagrams, resolveMarks, type DiagramCue, type PartCue } from "@/lib/marks";
import { praise, skipQuestions, topicQuestions } from "@/lib/questions";
import { rehearsedDoubts } from "@/lib/saved";
import lesson from "@/content/cell-lesson.json";
import timings from "@/content/cell-timings.json";

export const metadata: Metadata = { title: `${lesson.title} | LearnWithAI` };

// Our own drawings, read once on the server and put inline so cues can light a part by its id.
const svgs = new Map<string, string>();
function svg(name: string) {
  if (!svgs.has(name)) {
    const file = path.join(process.cwd(), "public", "diagrams", `${name}.svg`);
    let text = "";
    try {
      text = readFileSync(file, "utf8").replace(/<!--[\s\S]*?-->\n?/g, "");
    } catch {}
    svgs.set(name, text);
  }
  return svgs.get(name)!;
}

export default async function CellLessonPage({ searchParams }: PageProps<"/lesson/cell">) {
  const { presenter } = await searchParams;
  // Pick fields by hand: `speech` and `notes` must not reach the browser.
  const slides = lesson.slides.map((slide, i) => ({
    id: slide.id,
    title: slide.title,
    points: slide.points,
    marks: resolveMarks(slide, i, timings),
    subtitles: slide.narration.map((line) => line.subtitle),
    figure: figure(slide, i),
  }));

  return (
    <LessonPlayer
      lessonId={lesson.id}
      title={lesson.title}
      slides={slides}
      timings={timings}
      questions={topicQuestions}
      skipQuestions={skipQuestions}
      praise={praise}
      rehearsed={rehearsedDoubts("lesson")}
      presenter={presenter === "1"}
      audioSrc="/audio/cell/narration.wav"
    />
  );
}

type WithDiagrams = Parameters<typeof resolveDiagrams>[0] & { diagrams?: DiagramCue[]; parts?: PartCue[] };

function figure(slide: WithDiagrams, i: number) {
  if (!slide.diagrams?.length) return undefined;
  const times = resolveDiagrams(slide, i, timings, svg);
  const names = [...new Set(times.diagrams.map((d) => d.name))];
  return { ...times, svgs: Object.fromEntries(names.map((n) => [n, svg(n)])) };
}
