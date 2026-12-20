import { Check } from "lucide-react";
import { Field, GoTo, heading, SampleScreen } from "@/components/sample-screen";
import sample from "@/content/sample.json";

const { account, student } = sample;
const step = "flex flex-col gap-4 md:gap-5";
const stepTitle = "text-2xl font-semibold md:text-4xl";

export default function SignupPage() {
  return (
    <SampleScreen title="Create account" back={{ href: "/welcome", name: "Welcome" }}>
      <div className="flex flex-1 flex-col justify-center gap-7 md:gap-[5vh]">
        <h1 className={heading}>You first, then a parent.</h1>
        <div className="grid gap-8 lg:grid-cols-2 lg:gap-16">
          <section className={step}>
            <h2 className={stepTitle}>1. About you</h2>
            <Field label="Name" value={student.name} />
            <div className="grid grid-cols-2 gap-4 md:gap-5">
              <Field label="Class" value={student.class} />
              <Field label="Exam" value={student.exam} />
            </div>
          </section>
          <section className={step}>
            <h2 className={stepTitle}>2. A parent agrees</h2>
            <Field label="Parent’s phone number" value={account.parentPhone} />
            <p className="flex gap-3 text-xl text-pretty md:gap-4 md:text-2xl">
              <Check aria-hidden strokeWidth={3} className="mt-0.5 size-7 shrink-0 rounded-md bg-ink p-1 text-white" />
              I am {student.name}&rsquo;s parent. I agree to this account and to a weekly report.
            </p>
          </section>
        </div>
        <GoTo href="/diagnostic">Create account</GoTo>
      </div>
    </SampleScreen>
  );
}
