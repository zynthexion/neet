import type { Metadata } from "next";
import { LessonPlayer } from "@/components/lesson-player";
import { resolveMarks } from "@/lib/marks";
import lesson from "@/content/cell-lesson.json";
import timings from "@/content/cell-timings.json";

export const metadata: Metadata = { title: `${lesson.title} | LearnWithAI` };

export default function CellLessonPage() {
  // Pick fields by hand: `speech` and `notes` must not reach the browser.
  const slides = lesson.slides.map((slide, i) => ({
    id: slide.id,
    title: slide.title,
    points: slide.points,
    marks: resolveMarks(slide, i, timings),
    subtitles: slide.narration.map((line) => line.subtitle),
  }));

  return (
    <LessonPlayer
      lessonId={lesson.id}
      title={lesson.title}
      slides={slides}
      timings={timings}
      audioSrc="/audio/cell/narration.wav"
    />
  );
}
