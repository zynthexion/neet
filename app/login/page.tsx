import Link from "next/link";
import { Smartphone } from "lucide-react";
import { Field, GoTo, IconTile, heading, lead, SampleScreen, small, textLink, card } from "@/components/sample-screen";
import { cn } from "@/lib/utils";
import sample from "@/content/sample.json";

const { account, student } = sample;

export default function LoginPage() {
  return (
    <SampleScreen title="Log in" back={{ href: "/", name: "LearnWithAI" }}>
      <div className="enter grid flex-1 content-center gap-8 lg:grid-cols-2 lg:items-center lg:gap-16">
        <div className="flex flex-col gap-3">
          <h1 className={heading}>Welcome back, {student.name}.</h1>
          <p className={lead}>First, tell us your stage, then a short test to see where you are.</p>
        </div>
        <section aria-label="Log in" className={cn(card, "flex flex-col gap-5")}>
          <IconTile icon={Smartphone} />
          <Field label="Phone number" value={account.phone} />
          <Field label="Code from the text message" value={account.code} />
          <GoTo href="/start/stage">Log in</GoTo>
          <p className={small}>
            New here?{" "}
            <Link href="/signup" className={textLink}>
              Create account
            </Link>
          </p>
        </section>
      </div>
    </SampleScreen>
  );
}
