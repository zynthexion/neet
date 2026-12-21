import { heading, lead, SampleScreen } from "@/components/sample-screen";
import { SubjectTabs } from "@/components/subject-tabs";
import { slideRanges } from "@/lib/lesson";
import lesson from "@/content/cell-lesson.json";
import sample from "@/content/sample.json";
import timings from "@/content/cell-timings.json";

// Real lengths, from the narration.
const parts = slideRanges(timings).map(({ start, end }, i) => ({ title: lesson.slides[i].title, seconds: end - start }));

export default function SubjectsPage() {
  return (
    <SampleScreen title="Subjects">
      <div className="mx-auto flex w-full max-w-[72rem] flex-col gap-6 md:gap-10">
        <div className="flex flex-col gap-3">
          <h1 className={heading}>Class 11 chapters</h1>
          <p className={lead}>A few from each subject. Only the Cell lesson opens in this demo.</p>
        </div>
        <SubjectTabs subjects={sample.subjects.map((s) => ({ name: s.name, chapters: s.chapters.map((c) => c.title) }))} lesson={{ id: lesson.id, title: lesson.title, href: "/lesson/cell", parts }} />
      </div>
    </SampleScreen>
  );
}
