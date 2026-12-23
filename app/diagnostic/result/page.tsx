import type { Metadata } from "next";
import { SampleScreen } from "@/components/sample-screen";
import { FirstResult } from "@/components/start/first-result";
import { StartSteps } from "@/components/start-steps";
import sample from "@/content/sample.json";
import { STAGES, firstTestQuestions, sampleFirst } from "@/lib/test-bank";

export const metadata: Metadata = { title: "First test result" };

/** Why the roadmap looks the way it does. */
export default async function DiagnosticResultPage({ searchParams }: PageProps<"/diagnostic/result">) {
  const presenter = (await searchParams).presenter === "1";
  return (
    <SampleScreen title="First test result" sample={false}>
      <StartSteps at={4} />
      <FirstResult all={firstTestQuestions} sample={sampleFirst} stages={STAGES} name={sample.student.name} presenter={presenter} />
    </SampleScreen>
  );
}
