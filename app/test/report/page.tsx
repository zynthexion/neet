import type { Metadata } from "next";
import { SampleScreen } from "@/components/sample-screen";
import { TestReport } from "@/components/test/test-report";
import sample from "@/content/sample.json";
import { sampleFinished, testQuestions } from "@/lib/test-bank";

export const metadata: Metadata = { title: "Test report" };

export default async function TestReportPage({ searchParams }: PageProps<"/test/report">) {
  const presenter = (await searchParams).presenter === "1";
  return (
    <SampleScreen title="Test report" back={{ href: "/test", name: "Chapter test" }} sample={presenter}>
      <TestReport all={testQuestions} sample={sampleFinished} presenter={presenter} name={sample.student.name} />
    </SampleScreen>
  );
}
