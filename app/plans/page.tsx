import type { Metadata } from "next";
import { Check } from "lucide-react";
import { GoTo, heading, lead, SampleScreen, card, small } from "@/components/sample-screen";
import { PilotLabel } from "@/components/pilot-label";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Plans" };

// From the product plan: every plan has every lesson; plans differ only in live voice time and mentor time.
// Prices and exact minutes are still proposals, tested in the pilot, so none are shown.
const plans = [
  {
    name: "Starter",
    for: "Class 11, starting alongside school",
    voice: "Some live voice answers each day",
    adds: [] as string[],
  },
  {
    name: "Plus",
    for: "Class 12 and repeaters",
    voice: "More live voice answers each day",
    adds: [] as string[],
  },
  {
    name: "Pro",
    for: "Students catching up or coming back",
    voice: "The most live voice answers each day",
    adds: ["A call with a mentor every two weeks", "Hard doubts answered in writing within 12 hours, not 24"],
  },
];

const everyPlan = [
  "Every narrated lesson, never rationed",
  "Raise Hand, with typed doubts and the Smartboard",
  "A personal roadmap from the first test",
  "Practice, chapter tests and mock tests",
  "A weekly report for a parent",
  "A trained mentor if a student is having a hard time",
];

/** What each plan includes. No prices: they are tested in the pilot. Nothing is sold here. */
export default function PlansPage() {
  return (
    <SampleScreen title="Plans">
      <div className="enter flex flex-1 flex-col justify-center gap-7 md:gap-9">
        <div className="flex flex-col items-start gap-3">
          <PilotLabel />
          <h1 className={heading}>One student, one roadmap, on every plan.</h1>
          <p className={lead}>Plans differ only in live voice time and mentor time. Prices are being tested in the pilot.</p>
        </div>

        <ul className="grid gap-4 md:grid-cols-3" data-testid="plans">
          {plans.map((p, i) => (
            <li key={p.name} className={cn(card, "flex flex-col gap-4", i === 2 && "border-ink/40")}>
              <div className="flex flex-col gap-1">
                <h2 className="font-heading text-h1 leading-none font-semibold">{p.name}</h2>
                <p className="text-body text-muted-foreground">{p.for}</p>
              </div>
              <p className="rounded-xl bg-muted px-3.5 py-2.5 text-body font-semibold" data-testid="price">
                To be tested in pilot
              </p>
              <ul className="flex flex-col gap-2.5">
                {[p.voice, ...p.adds].map((f) => (
                  <li key={f} className="flex gap-2.5 text-body">
                    <Check aria-hidden className="mt-1 size-4 shrink-0 text-ink" strokeWidth={3} />
                    {f}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>

        <section className="flex flex-col gap-3">
          <h2 className="font-heading text-h2 font-semibold">Every plan includes</h2>
          <ul className="grid gap-x-6 gap-y-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {everyPlan.map((f) => (
              <li key={f} className="flex gap-2.5 text-body">
                <Check aria-hidden className="mt-1 size-4 shrink-0 text-bio-deep" strokeWidth={3} />
                {f}
              </li>
            ))}
          </ul>
        </section>

        <div className="flex flex-col items-start gap-2">
          <GoTo href="/#beta">Join the beta</GoTo>
          <p className={small}>Nothing is sold in this demo, and the beta form sends nothing.</p>
        </div>
      </div>
    </SampleScreen>
  );
}
