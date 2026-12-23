import type { Metadata } from "next";
import { SampleScreen } from "@/components/sample-screen";
import { TestAnswers } from "@/components/test/test-answers";
import sample from "@/content/sample.json";
import { sampleFinished, testQuestions } from "@/lib/test-bank";

export const metadata: Metadata = { title: "Test answers" };

export default async function TestAnswersPage({ searchParams }: PageProps<"/test/answers">) {
  const presenter = (await searchParams).presenter === "1";
  return (
    <SampleScreen title="Answers" back={{ href: `/test/report${presenter ? "?presenter=1" : ""}`, name: "Test report" }} sample={presenter}>
      <TestAnswers all={testQuestions} sample={sampleFinished} presenter={presenter} name={sample.student.name} />
    </SampleScreen>
  );
}
