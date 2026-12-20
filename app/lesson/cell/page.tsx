import type { Metadata } from "next";
import { LessonPlayer } from "@/components/lesson-player";
import { resolveMarks } from "@/lib/marks";
import { praise, skipQuestions, topicQuestions } from "@/lib/questions";
import { rehearsedDoubts } from "@/lib/saved";
import lesson from "@/content/cell-lesson.json";
import timings from "@/content/cell-timings.json";

export const metadata: Metadata = { title: `${lesson.title} | LearnWithAI` };

export default async function CellLessonPage({ searchParams }: PageProps<"/lesson/cell">) {
  const { presenter } = await searchParams;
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
      questions={topicQuestions}
      skipQuestions={skipQuestions}
      praise={praise}
      rehearsed={rehearsedDoubts("lesson")}
      presenter={presenter === "1"}
      audioSrc="/audio/cell/narration.wav"
    />
  );
}
