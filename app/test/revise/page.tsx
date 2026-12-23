import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GoTo, SampleScreen } from "@/components/sample-screen";
import { MarkedPoints } from "@/components/slide-marks";
import lesson from "@/content/cell-lesson.json";
import timings from "@/content/cell-timings.json";
import { resolveMarks } from "@/lib/marks";

export const metadata: Metadata = { title: "Revise a slide" };

/** One lesson slide on its own, with all its pen marks. It doesn't change the lesson or its progress. */
export default async function RevisePage({ searchParams }: PageProps<"/test/revise">) {
  const { slide: id, presenter, from } = await searchParams;
  const i = lesson.slides.findIndex((s) => s.id === id);
  if (i === -1) notFound();
  const slide = lesson.slides[i];
  return (
    <SampleScreen title="Revise" back={from === "mistakes" ? { href: "/mistakes", name: "Mistakes" } : from === "result" ? { href: "/diagnostic/result", name: "First test result" } : { href: `/test/report${presenter === "1" ? "?presenter=1" : ""}`, name: "Test report" }} sample={false}>
      <div className="enter flex flex-1 flex-col justify-center gap-6">
        <p className="text-body font-semibold text-muted-foreground">
          Cell lesson, slide {i + 1} of {lesson.slides.length}
        </p>
        <div data-testid="revise-slide" className="flex flex-col gap-6 rounded-[24px] border border-line bg-white p-6 text-[rgb(31,26,58)] shadow-lift md:p-10">
          <h1 className="font-heading text-[2rem] leading-[1.05] font-semibold md:text-[2.75rem]">{slide.title}</h1>
          <MarkedPoints points={slide.points} marks={resolveMarks(slide, i, timings)} time={Number.MAX_SAFE_INTEGER} />
        </div>
        <GoTo href="/lesson/cell">Open the lesson</GoTo>
      </div>
    </SampleScreen>
  );
}
