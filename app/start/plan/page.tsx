import type { Metadata } from "next";
import { heading, lead, SampleScreen } from "@/components/sample-screen";
import { TestPlan } from "@/components/start/test-plan";
import { StartSteps } from "@/components/start-steps";
import { STAGES, sampleFirst, stageTests } from "@/lib/test-bank";

export const metadata: Metadata = { title: "Your first test" };

export default function TestPlanPage() {
  return (
    <SampleScreen title="First test" back={{ href: "/start/stage", name: "Your stage" }} sample={false}>
      <div className="enter flex flex-1 flex-col justify-center gap-6 md:gap-8">
        <StartSteps at={3} />
        <div className="flex flex-col gap-2">
          <h1 className={heading}>A short test, to see where you are.</h1>
          <p className={lead}>Nothing to prepare. Leave a question blank if you don&rsquo;t know it: a wrong answer costs a mark.</p>
        </div>
        <TestPlan stages={STAGES} tests={stageTests} fallback={sampleFirst.choice} />
      </div>
    </SampleScreen>
  );
}
