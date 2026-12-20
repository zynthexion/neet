import type { Metadata } from "next";
import { ProgressScreen } from "@/components/progress-screen";
import lesson from "@/content/cell-lesson.json";

export const metadata: Metadata = { title: "My progress | LearnWithAI" };

export default function ProgressPage() {
  return (
    <ProgressScreen
      lessonId={lesson.id}
      title={lesson.title}
      href="/lesson/cell"
      slides={lesson.slides.map((s) => s.title)}
    />
  );
}
