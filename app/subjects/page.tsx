import Link from "next/link";
import { heading, item, lead, SampleScreen, textLink } from "@/components/sample-screen";
import lesson from "@/content/cell-lesson.json";
import sample from "@/content/sample.json";
import { cn } from "@/lib/utils";

export default function SubjectsPage() {
  return (
    <SampleScreen title="Subjects">
      <div className="flex flex-1 flex-col justify-center gap-8 md:gap-[6vh]">
        <div className="flex flex-col gap-3">
          <h1 className={heading}>Class 11 chapters</h1>
          <p className={lead}>A few from each subject. Only the Cell lesson opens in this demo.</p>
        </div>
        <div className="grid gap-8 lg:grid-cols-3 lg:gap-12">
          {sample.subjects.map(({ name, chapters }) => (
            <section key={name} className="flex flex-col gap-4 md:gap-5">
              <h2 className="font-heading text-3xl leading-none font-bold md:text-5xl">{name}</h2>
              <ul className="flex flex-col gap-3 md:gap-4">
                {chapters.map((chapter) => (
                  <li key={chapter} className={cn(item, chapter !== lesson.title && "font-normal text-muted-foreground")}>
                    {chapter === lesson.title ? (
                      <Link href="/lesson/cell" className={cn(textLink, "decoration-ink decoration-3")}>
                        {chapter}
                      </Link>
                    ) : (
                      chapter
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </SampleScreen>
  );
}
