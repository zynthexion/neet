import type { Metadata } from "next";
import { SampleScreen } from "@/components/sample-screen";
import { MyRoadmap } from "@/components/start/my-roadmap";
import { chapterStatus, type Status } from "@/components/status-mark";
import sample from "@/content/sample.json";
import { STAGE_TAGS, STAGES, firstTestQuestions, sampleFirst } from "@/lib/test-bank";

export const metadata: Metadata = { title: "Roadmap" };

const statuses: Record<string, Status> = Object.fromEntries(
  sample.subjects.flatMap((s) =>
    s.chapters.filter((c) => !c.live).map((c) => [c.title, chapterStatus((c.topics ?? []).map((t) => t.status as Status))]),
  ),
);

const live = sample.subjects.flatMap((s) => s.chapters).find((c) => c.live)!;

export default function RoadmapPage() {
  return (
    <SampleScreen title="Roadmap" sample={false}>
      <MyRoadmap
        all={firstTestQuestions}
        sample={sampleFirst}
        stages={STAGES}
        tags={STAGE_TAGS}
        statuses={statuses}
        live={{ title: live.title, href: `/lesson/${live.live}` }}
        name={sample.student.name}
      />
    </SampleScreen>
  );
}
