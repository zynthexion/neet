import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SampleScreen } from "@/components/sample-screen";
import { TestFlow } from "@/components/test/test-flow";
import { testChapters, testQuestions, testReviewed } from "@/lib/test-bank";

export const metadata: Metadata = { title: "Chapter test" };

export default async function TestPage({ searchParams }: PageProps<"/test">) {
  // The presenter goes straight to a finished sample test.
  if ((await searchParams).presenter === "1") redirect("/test/report?presenter=1");
  return (
    <SampleScreen title="Chapter test" sample={false}>
      <TestFlow questions={testQuestions} chapters={testChapters} reviewed={testReviewed} />
    </SampleScreen>
  );
}
