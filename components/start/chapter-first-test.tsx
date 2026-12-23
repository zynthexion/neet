"use client";

import Link from "next/link";
import { card, small } from "@/components/sample-screen";
import { useFirstScore, type FirstSample } from "@/components/start/use-first-score";
import { buildRoadmap } from "@/lib/roadmap";
import type { TestQuestion } from "@/lib/test";
import { cn } from "@/lib/utils";

type Props = { all: TestQuestion[]; sample: FirstSample; chapter: string; name: string };

/** How the first test went in this chapter, and where the chapter sits on the roadmap. */
export function ChapterFirstTest({ all, sample, chapter, name }: Props) {
  const first = useFirstScore(all, sample);
  if (first === null) return null;
  const { choice, score, isSample } = first.view;
  const area = score?.areas.find((a) => a.chapter === chapter);
  const map = buildRoadmap(choice.stage, choice.tags, score?.improve.map((a) => a.chapter) ?? []);
  const step = map.steps.findIndex((s) => s.title === chapter);
  const whose = isSample ? `${name}'s` : "Your";

  return (
    <section className={cn(card, "flex flex-col gap-3")} data-testid="chapter-first">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-heading text-h2 font-semibold">{whose} first test in this chapter</h2>
      </div>
      {area ? (
        <>
          <p className="text-body font-semibold" data-testid="chapter-score">
            {area.right} of {area.asked} right
            {area.wrong ? `, ${area.wrong} wrong` : ""}
            {area.skipped ? `, ${area.skipped} left blank` : ""}
          </p>
          <div aria-hidden className="h-2 overflow-hidden rounded-full bg-chem-wash">
            <div className="fill-x h-full rounded-full bg-chem" style={{ width: `${area.share * 100}%` }} />
          </div>
        </>
      ) : (
        <p className="text-body">{score ? "Not in the first test." : "No first test taken in this tab yet."}</p>
      )}
      <p className={small} data-testid="chapter-step">
        {step >= 0 ? (
          <>
            Step {step + 1} of {map.steps.length} on{" "}
            <Link href="/roadmap" className="font-semibold text-foreground underline underline-offset-4">
              {isSample ? `${name}'s roadmap` : "your roadmap"}
            </Link>
            .
          </>
        ) : (
          "Not on the roadmap for this stage."
        )}
      </p>
    </section>
  );
}
