import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { SampleLabel } from "@/components/sample-label";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const heading = "font-heading text-[clamp(2.25rem,min(4.6vw,8.5vh),5.25rem)] leading-[1.02] font-bold text-balance";
export const lead = "text-xl text-pretty text-muted-foreground md:text-3xl";
export const small = "text-lg text-muted-foreground md:text-2xl";
export const item = "text-xl leading-tight font-semibold text-pretty md:text-[clamp(1.375rem,1.7vw,2rem)]";
export const textLink = "rounded-sm font-semibold text-foreground underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-ring";

type FrameProps = {
  title: string;
  back?: { href: string; name: string };
  /** Off only where the page labels its own parts. */
  sample?: boolean;
  children: React.ReactNode;
};

/** The frame for a screen that only shows how the app will look. Nothing on it is saved or sent. */
export function SampleScreen({ title, back = { href: "/", name: "Home" }, sample = true, children }: FrameProps) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[110rem] flex-col gap-6 px-5 py-5 md:gap-8 md:px-14 md:py-8">
      <header className="flex items-center gap-3 text-lg md:text-2xl">
        <Link href={back.href} aria-label={back.name} className="-m-2 rounded-lg p-2 focus-visible:outline-3 focus-visible:outline-ring">
          <ArrowLeft className="size-6 md:size-8" />
        </Link>
        <p className="mr-auto font-semibold">{title}</p>
        {sample && <SampleLabel />}
      </header>
      {children}
    </main>
  );
}

/** Looks like a button and only ever goes to another screen. */
export function GoTo({ href, quiet, children }: { href: string; quiet?: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={cn(
        buttonVariants({ variant: quiet ? "secondary" : "default" }),
        "h-14 self-start rounded-2xl px-6 text-xl font-semibold md:h-18 md:px-10 md:text-3xl",
      )}
    >
      {children}
    </Link>
  );
}

/** Filled in and read-only, so nobody types a real name or number during the demo. */
export function Field({ label, value }: { label: string; value: string }) {
  return (
    <label className="flex flex-col gap-1">
      <span className={small}>{label}</span>
      <input
        readOnly
        value={value}
        className="h-13 w-full rounded-xl border-2 border-foreground/25 bg-card px-4 text-xl font-semibold focus-visible:outline-3 focus-visible:outline-ring md:h-16 md:px-5 md:text-3xl"
      />
    </label>
  );
}

/** How many were right, as a bar and in words. */
export function Score({ name, correct, questions, note }: { name: string; correct: number; questions: number; note?: string }) {
  return (
    <li className="flex flex-col gap-1.5 md:gap-2">
      <div className="flex items-baseline justify-between gap-4">
        <span className={item}>{name}</span>
        <span className={cn(small, "shrink-0")}>
          {correct} of {questions}
        </span>
      </div>
      <div aria-hidden className="h-3 overflow-hidden rounded-full bg-foreground/10 md:h-4">
        <div className="h-full rounded-full bg-ink" style={{ width: `${(correct / questions) * 100}%` }} />
      </div>
      {note && <span className="text-lg font-semibold text-ink md:text-2xl">{note}</span>}
    </li>
  );
}
