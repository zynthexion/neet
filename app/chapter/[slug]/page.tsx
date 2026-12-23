import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GoTo, SampleScreen, heading, lead } from "@/components/sample-screen";
import { PilotLabel } from "@/components/pilot-label";
import { ChapterFirstTest } from "@/components/start/chapter-first-test";
import sample from "@/content/sample.json";
import syllabus from "@/content/syllabus.json";
import topics from "@/content/test-topics.json";
import { chapterSlug } from "@/lib/first-test";
import { TONE, tone } from "@/lib/subject-tone";
import { firstTestQuestions, sampleFirst } from "@/lib/test-bank";
import { cn } from "@/lib/utils";

const live = sample.subjects.flatMap((s) => s.chapters).find((c) => c.live)!;
const find = (slug: string) => syllabus.chapters.find((c) => chapterSlug(c.title) === slug);

export const dynamicParams = false;
export function generateStaticParams() {
  return syllabus.chapters.map((c) => ({ slug: chapterSlug(c.title) }));
}

export async function generateMetadata({ params }: PageProps<"/chapter/[slug]">): Promise<Metadata> {
  return { title: find((await params).slug)?.title ?? "Chapter" };
}

/** One chapter: how the first test went in it, and the way in. Only Cell has a lesson so far. */
export default async function ChapterPage({ params }: PageProps<"/chapter/[slug]">) {
  const chapter = find((await params).slug);
  if (!chapter) notFound();
  const isLive = chapter.title === live.title;
  const t = TONE[tone(chapter.subject)];

  return (
    <SampleScreen title="Chapter" back={{ href: "/diagnostic/result", name: "First test result" }}>
      <div className="enter grid flex-1 gap-6 lg:grid-cols-[1.2fr_1fr] lg:gap-12">
        <section className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className={cn("rounded-full px-3 py-0.5 text-small font-semibold", t.wash, t.text)}>{chapter.subject}</span>
            <span className="text-small font-semibold text-muted-foreground">Class {chapter.class}</span>
            {chapter.weight === "high" && <span className="rounded-full bg-ink-wash px-3 py-0.5 text-small font-semibold text-ink">High weightage</span>}
          </div>
          <h1 className={heading}>{chapter.title}</h1>
          {isLive ? (
            <>
              <p className={lead}>A narrated lesson in Manglish, with Raise Hand for any doubt, and a chapter test.</p>
              <ul className="flex flex-col gap-2.5" data-testid="chapter-topics">
                {topics.topics.map((tp) => (
                  <li key={tp.name} className="flex gap-3 text-body font-semibold">
                    <span aria-hidden className="mt-2.5 h-1.5 w-4 shrink-0 rounded-full bg-ink" />
                    {tp.name}
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-3">
                <GoTo href={`/lesson/${live.live}`}>Open the lesson</GoTo>
                <GoTo href="/test" quiet>
                  Take the chapter test
                </GoTo>
              </div>
            </>
          ) : (
            <>
              <PilotLabel />
              <p className={lead} data-testid="chapter-pilot">
                Lesson coming in pilot: a narrated lesson in Manglish, with Raise Hand and a chapter test, like the Cell chapter.
              </p>
              <div className="flex flex-wrap gap-3">
                <GoTo href="/roadmap">See my roadmap</GoTo>
                <GoTo href={`/lesson/${live.live}`} quiet>
                  Try the Cell lesson
                </GoTo>
              </div>
            </>
          )}
        </section>
        <div className="flex flex-col gap-4">
          <ChapterFirstTest all={firstTestQuestions} sample={sampleFirst} chapter={chapter.title} name={sample.student.name} />
        </div>
      </div>
    </SampleScreen>
  );
}
