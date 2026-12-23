import Link from "next/link";
import { ArrowLeft, type LucideIcon } from "lucide-react";
import { AppMenu } from "@/components/app-menu";
import { SampleLabel } from "@/components/sample-label";
import { TextSize } from "@/components/text-size";
import { buttonVariants } from "@/components/ui/button";
import { TONE, type Tone } from "@/lib/subject-tone";
import { cn } from "@/lib/utils";
import { HOME } from "@/lib/routes";

export const heading = "font-heading text-[2.25rem] leading-[1.05] font-semibold text-balance md:text-display";
export const lead = "text-body text-pretty text-muted-foreground md:text-h2";
export const small = "text-small text-muted-foreground md:text-body";
export const item = "text-body leading-tight font-semibold text-pretty md:text-[1.1875rem]";
export const textLink = "rounded-sm font-semibold text-foreground underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-ring";

type FrameProps = {
  title: string;
  back?: { href: string; name: string };
  /** Off only where the page labels its own parts. */
  sample?: boolean;
  children: React.ReactNode;
};

/** A white card with a fine line, for one part of a screen. */
export const card = "rounded-[20px] border border-line bg-card p-5 md:p-7";

/** The frame for a screen that only shows how the app will look. Nothing on it is saved or sent. */
export function SampleScreen({ title, back = { href: HOME, name: "Home" }, sample = true, children }: FrameProps) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-6xl flex-col gap-6 px-5 py-4 md:gap-8 md:px-10 md:py-6">
      <header className="flex min-h-9 items-center gap-3 text-body">
        <Link href={back.href} aria-label={back.name} className="-m-2 rounded-lg p-2 focus-visible:outline-3 focus-visible:outline-ring">
          <ArrowLeft className="size-5" />
        </Link>
        <p className="mr-auto font-semibold">{title}</p>
        {sample && <SampleLabel />}
        <TextSize className="max-md:hidden" />
        <AppMenu />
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
        "lift h-12 self-start rounded-xl px-6 text-body font-semibold md:h-13",
        !quiet && "bg-ink text-white hover:bg-ink/90",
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
        className="h-12 w-full rounded-xl border border-line bg-card px-4 text-body font-semibold focus-visible:outline-3 focus-visible:outline-ring md:h-13"
      />
    </label>
  );
}

/** How many were right, as a bar and in words. */
export function Score({
  name,
  correct,
  questions,
  note,
  tone = "ink",
}: {
  name: string;
  correct: number;
  questions: number;
  note?: string;
  tone?: Tone;
}) {
  return (
    <li className="flex flex-col gap-1.5 md:gap-2">
      <div className="flex items-baseline justify-between gap-4">
        <span className={item}>{name}</span>
        <span className={cn(small, "shrink-0")}>
          {correct} of {questions}
        </span>
      </div>
      <div aria-hidden className={cn("h-2 overflow-hidden rounded-full md:h-2.5", TONE[tone].wash)}>
        <div className={cn("fill-x h-full rounded-full", TONE[tone].fill)} style={{ width: `${(correct / questions) * 100}%` }} />
      </div>
      {note && <span className={cn("text-small font-semibold md:text-body", TONE[tone].text)}>{note}</span>}
    </li>
  );
}

/** A small coloured square with an icon, to mark what a card is about. */
export function IconTile({ icon: Icon, tone = "ink", className }: { icon: LucideIcon; tone?: Tone; className?: string }) {
  return (
    <span aria-hidden className={cn("grid size-10 shrink-0 place-items-center rounded-xl md:size-11", TONE[tone].wash, TONE[tone].text, className)}>
      <Icon className="size-5 md:size-6" strokeWidth={2.25} />
    </span>
  );
}
