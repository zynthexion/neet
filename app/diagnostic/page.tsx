import type { Metadata } from "next";
import { SampleScreen } from "@/components/sample-screen";
import { FirstTest } from "@/components/start/first-test";
import { sampleFirst, stageTests } from "@/lib/test-bank";

export const metadata: Metadata = { title: "First test" };

export default function DiagnosticPage() {
  return (
    <SampleScreen title="First test" back={{ href: "/start/plan", name: "First test" }} sample={false}>
      <FirstTest tests={stageTests} fallback={sampleFirst.choice} />
    </SampleScreen>
  );
}
