import type { Metadata } from "next";
import { heading, lead, SampleScreen } from "@/components/sample-screen";
import { StagePicker } from "@/components/start/stage-picker";
import { StartSteps } from "@/components/start-steps";
import { STAGE_TAGS, STAGES, sampleFirst } from "@/lib/test-bank";

export const metadata: Metadata = { title: "Your stage" };

export default function StagePage() {
  return (
    <SampleScreen title="Your stage" back={{ href: "/consent", name: "Parent consent" }} sample={false}>
      <div className="enter flex flex-1 flex-col gap-6 md:gap-8">
        <StartSteps at={2} />
        <div className="flex flex-col gap-2">
          <h1 className={heading}>How much time is left?</h1>
          <p className={lead}>Your stage decides your first test and the shape of your roadmap.</p>
        </div>
        <StagePicker stages={STAGES} tags={STAGE_TAGS} fallback={sampleFirst.choice} />
      </div>
    </SampleScreen>
  );
}
