import type { Metadata } from "next";
import { MessageCircleQuestion, Mic, UserPlus } from "lucide-react";
import { GoTo, heading, lead, SampleScreen, card, small } from "@/components/sample-screen";
import { PilotLabel } from "@/components/pilot-label";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Study together" };

const steps = [
  { icon: UserPlus, title: "Invite classmates", text: "Send a link from the lesson. Friends join the same lesson on their own phones." },
  { icon: MessageCircleQuestion, title: "Answer the end question", text: "Each of you gets a different question on the topic you just learned." },
  { icon: Mic, title: "Explain it, chat or call", text: "Explain a friend's mistake by voice, chat with one friend or the whole group, or call them." },
];

/** What studying together will be, and the scripted preview in the lesson. Nothing here is built for real. */
export default function TogetherPage() {
  return (
    <SampleScreen title="Together">
      <div className="enter flex flex-1 flex-col justify-center gap-8">
        <div className="flex flex-col items-start gap-3">
          <PilotLabel />
          <h1 className={heading}>Explaining it is the best way to learn it.</h1>
          <p className={lead}>Study a lesson with a classmate, then teach each other the parts you got wrong.</p>
        </div>
        <ol className="grid gap-4 md:grid-cols-3">
          {steps.map(({ icon: Icon, title, text }, i) => (
            <li key={title} className={cn(card, "flex flex-col gap-3")}>
              <div className="flex items-center gap-3">
                <span aria-hidden className="grid size-11 place-items-center rounded-xl bg-ink-wash text-ink">
                  <Icon className="size-6" />
                </span>
                <span className="text-small font-semibold text-muted-foreground">Step {i + 1}</span>
              </div>
              <h2 className="font-heading text-h2 leading-tight font-semibold">{title}</h2>
              <p className="text-body text-pretty text-muted-foreground">{text}</p>
            </li>
          ))}
        </ol>
        <div className="flex flex-col items-start gap-2">
          <GoTo href="/lesson/cell?presenter=1">See the preview in the Cell lesson</GoTo>
          <p className={small}>
            A presenter preview with three sample classmates, a group chat and a call screen. Tap Invite classmate at the top of the
            lesson. Nothing is sent.
          </p>
        </div>
      </div>
    </SampleScreen>
  );
}
