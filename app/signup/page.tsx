import { BookOpen, Phone, UserRound } from "lucide-react";
import { Field, GoTo, IconTile, heading, lead, SampleScreen, card } from "@/components/sample-screen";
import { StartSteps } from "@/components/start-steps";
import { cn } from "@/lib/utils";
import sample from "@/content/sample.json";

const { account, student } = sample;
const part = cn(card, "flex flex-col gap-4");
const partTitle = "flex items-center gap-3 font-heading text-h2 font-semibold";

export default function SignupPage() {
  return (
    <SampleScreen title="Create account" back={{ href: "/welcome", name: "Welcome" }}>
      <div className="enter flex flex-1 flex-col justify-center gap-6 md:gap-8">
        <StartSteps at={0} />
        <div className="flex flex-col gap-2">
          <h1 className={heading}>First, about you.</h1>
          <p className={lead}>A parent agrees next. Nothing is kept until they do.</p>
        </div>
        <div className="grid gap-4 lg:grid-cols-3 lg:gap-6">
          <section className={part}>
            <h2 className={partTitle}>
              <IconTile icon={UserRound} tone="phy" /> Name
            </h2>
            <Field label="Your name" value={student.name} />
          </section>
          <section className={part}>
            <h2 className={partTitle}>
              <IconTile icon={BookOpen} tone="bio" /> Class and exam
            </h2>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Class" value={student.class} />
              <Field label="Exam" value={student.exam} />
            </div>
          </section>
          <section className={part}>
            <h2 className={partTitle}>
              <IconTile icon={Phone} tone="chem" /> Phone
            </h2>
            <Field label="Your phone number" value={account.phone} />
          </section>
        </div>
        <GoTo href="/consent">Next: a parent agrees</GoTo>
      </div>
    </SampleScreen>
  );
}
