import type { Metadata } from "next";
import { SampleScreen } from "@/components/sample-screen";
import { Mistakes } from "@/components/test/mistakes";
import sample from "@/content/sample.json";
import { sampleFinished, testQuestions } from "@/lib/test-bank";

export const metadata: Metadata = { title: "Mistakes to revise" };

export default function MistakesPage() {
  return (
    <SampleScreen title="Mistakes" sample={false}>
      <Mistakes all={testQuestions} sample={sampleFinished} name={sample.student.name} />
    </SampleScreen>
  );
}
