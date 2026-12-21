import { Check, ShieldCheck, UserRound } from "lucide-react";
import { Field, GoTo, IconTile, heading, SampleScreen, card } from "@/components/sample-screen";
import { cn } from "@/lib/utils";
import sample from "@/content/sample.json";

const { account, student } = sample;
const step = cn(card, "flex flex-col gap-4");
const stepTitle = "font-heading text-h2 font-semibold";

export default function SignupPage() {
  return (
    <SampleScreen title="Create account" back={{ href: "/welcome", name: "Welcome" }}>
      <div className="enter flex flex-1 flex-col justify-center gap-7 md:gap-8">
        <h1 className={heading}>You first, then a parent.</h1>
        <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
          <section className={step}>
            <h2 className={cn(stepTitle, "flex items-center gap-3")}>
              <IconTile icon={UserRound} tone="phy" />
              1. About you
            </h2>
            <Field label="Name" value={student.name} />
            <div className="grid grid-cols-2 gap-4 md:gap-5">
              <Field label="Class" value={student.class} />
              <Field label="Exam" value={student.exam} />
            </div>
          </section>
          <section className={step}>
            <h2 className={cn(stepTitle, "flex items-center gap-3")}>
              <IconTile icon={ShieldCheck} tone="bio" />
              2. A parent agrees
            </h2>
            <Field label="Parent’s phone number" value={account.parentPhone} />
            <p className="flex gap-3 text-body text-pretty">
              <Check aria-hidden strokeWidth={3} className="mt-0.5 size-6 shrink-0 rounded-md bg-bio p-1 text-white" />
              I am {student.name}&rsquo;s parent. I agree to this account and to a weekly report.
            </p>
          </section>
        </div>
        <GoTo href="/diagnostic">Create account</GoTo>
      </div>
    </SampleScreen>
  );
}
