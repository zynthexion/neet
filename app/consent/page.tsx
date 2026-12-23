import type { Metadata } from "next";
import { Check, EyeOff, ShieldCheck } from "lucide-react";
import { ConsentCode } from "@/components/consent-code";
import { PilotLabel } from "@/components/pilot-label";
import { Field, IconTile, heading, lead, SampleScreen, card } from "@/components/sample-screen";
import { StartSteps } from "@/components/start-steps";
import { cn } from "@/lib/utils";
import sample from "@/content/sample.json";

export const metadata: Metadata = { title: "Parent consent" };

const { account, student } = sample;
const part = cn(card, "flex flex-col gap-4");
const partTitle = "flex items-center gap-3 font-heading text-h2 font-semibold";
const tick = "flex gap-3 text-body text-pretty";
const tickIcon = "mt-0.5 size-6 shrink-0 rounded-md bg-bio p-1 text-white";

export default function ConsentPage() {
  return (
    <SampleScreen title="Parent consent" back={{ href: "/signup", name: "Create account" }}>
      <div className="enter flex flex-1 flex-col justify-center gap-6 md:gap-8">
        <StartSteps at={1} />
        <div className="flex flex-col gap-2">
          <h1 className={heading}>A parent agrees first.</h1>
          <p className={lead}>
            {student.name} is under 18, so a parent says yes before anything about {student.name} is kept.
          </p>
        </div>
        <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
          <section className={part}>
            <h2 className={partTitle}>
              <IconTile icon={ShieldCheck} tone="bio" /> What we keep
            </h2>
            <ul className="flex flex-col gap-2.5">
              {["Name, class and exam", "Answers to questions and tests", "Time spent studying", "A weekly report to this parent"].map((t) => (
                <li key={t} className={tick}>
                  <Check aria-hidden strokeWidth={3} className={tickIcon} /> {t}
                </li>
              ))}
            </ul>
            <h3 className="mt-2 flex items-center gap-2 text-body font-semibold">
              <EyeOff aria-hidden className="size-5 text-ink" /> What we don&rsquo;t keep
            </h3>
            <p className="text-body text-pretty text-muted-foreground">
              Voice recordings: a spoken doubt is turned into words, answered, and the recording is not kept. No video of any student.
            </p>
          </section>
          <section className={part}>
            <h2 className={partTitle}>
              <IconTile icon={ShieldCheck} tone="phy" /> Parent
            </h2>
            <Field label="Parent’s phone number" value={account.parentPhone} />
            <p className={tick}>
              <Check aria-hidden strokeWidth={3} className={tickIcon} />
              I am {student.name}&rsquo;s parent, I am over 18, and I agree to this account and to a weekly report.
            </p>
            <div className="flex flex-wrap items-center gap-2 rounded-xl bg-muted/70 px-3.5 py-2.5 text-body">
              <span className="font-semibold">Confirm you are an adult with DigiLocker</span>
              <PilotLabel />
            </div>
            <ConsentCode code={account.code} />
          </section>
        </div>
      </div>
    </SampleScreen>
  );
}
