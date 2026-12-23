import Link from "next/link";
import { BetaForm } from "@/components/landing/beta-form";
import { CheckDemo } from "@/components/landing/check-demo";
import { DiagramDemo } from "@/components/landing/diagram-demo";
import { HeroSlide } from "@/components/landing/hero-slide";
import { LessonLine } from "@/components/landing/lesson-line";
import { MistakesDemo } from "@/components/landing/mistakes-demo";
import { NumericalDemo } from "@/components/landing/numerical-demo";
import { ParentDemo } from "@/components/landing/parent-demo";
import { PlanDemo } from "@/components/landing/plan-demo";
import { RaiseHandDemo } from "@/components/landing/raise-hand-demo";
import { FormulaStrip } from "@/components/landing/formula-strip";
import { Reveal } from "@/components/landing/reveal";
import { HandCircle, MarginNote, PaperClip, PenaPen, Pencil, Sparkle, Squiggle, StickyNote } from "@/components/landing/sketch";
import { ScrollPencil } from "@/components/landing/scroll-pencil";
import { Steps } from "@/components/landing/steps";
import { Teachers } from "@/components/landing/teachers";
import { TogetherDemo } from "@/components/landing/together-demo";
import { TextSize } from "@/components/text-size";
import { buttonVariants } from "@/components/ui/button";
import lesson from "@/content/cell-lesson.json";
import saved from "@/content/saved-answers.json";
import sample from "@/content/sample.json";
import timings from "@/content/cell-timings.json";
import { slideRanges } from "@/lib/lesson";
import { toLine } from "@/lib/line";
import { figure } from "@/lib/figures";
import { resolveMarks } from "@/lib/marks";
import { skipQuestions, topicQuestions } from "@/lib/questions";
import { cn } from "@/lib/utils";
import { HOME } from "@/lib/routes";


// The hero plays slide 5 of the real Cell lesson: it has the most pen work.
const HERO = 4;
const heroSlide = lesson.slides[HERO];
const range = slideRanges(timings)[HERO];
const hero = {
  title: heroSlide.title,
  points: heroSlide.points,
  marks: resolveMarks(heroSlide, HERO, timings),
  start: range.start,
  end: range.end,
  // Only the English subtitles reach the browser, never the narration script.
  lines: timings.lines
    .filter((l) => l.slide === HERO)
    .map((l) => ({ start: l.start, end: l.end, subtitle: heroSlide.narration[l.line].subtitle })),
};

// The diagram slides of the Cell lesson, each part lit as the narration names it.
const TABS: [number, string][] = [
  [1, "Two cell types"],
  [3, "Endomembrane"],
  [5, "Ribosome"],
  [6, "Plant vs animal"],
];
const diagramSlides = TABS.map(([i, tab]) => {
  const slide = lesson.slides[i];
  const fig = figure(slide, i, timings);
  if (!fig) throw new Error(`${slide.id} has no diagram`);
  const { start, end } = slideRanges(timings)[i];
  return {
    id: slide.id,
    tab,
    title: slide.title,
    points: slide.points,
    marks: resolveMarks(slide, i, timings),
    figure: fig,
    start,
    end,
    // English subtitles only, never the narration script.
    lines: timings.lines.filter((l) => l.slide === i).map((l) => ({ start: l.start, subtitle: slide.narration[l.line].subtitle })),
  };
});

function answer(id: string) {
  const a = saved.find((s) => s.id === id);
  if (!a) throw new Error(`No saved answer ${id}`);
  return { doubt: a.doubt, board: a.board, ...toLine("saved", a.speech) };
}
const ribosome = answer("doubt-3");
const physics = answer("physics-1");
const ribosomeSlide = lesson.slides[5];

// Section 2: the end-of-topic question, and the "I know this" question for the same slide.
const pick = ({ question, options, answer }: { question: string; options: string[]; answer: number }) => ({ question, options, answer });
const check = pick(topicQuestions[0]);
const skip = pick(skipQuestions[topicQuestions[0].slide]);

const biology = sample.subjects[0].chapters.slice(0, 6).map((c) => ({
  title: c.title,
  status: c.live
    ? ("doing" as const)
    : c.topics?.every((t) => t.status === "done")
      ? ("done" as const)
      : c.topics?.some((t) => t.status === "revise")
        ? ("revise" as const)
        : ("todo" as const),
}));

const section = "mx-auto grid w-full max-w-6xl scroll-mt-4 items-start gap-8 px-5 py-14 md:px-10 md:py-20 lg:grid-cols-2 lg:gap-16";
const heading = "font-heading text-h1 leading-[1.05] font-semibold text-balance md:text-[2.75rem]";
const column = "flex flex-col gap-4 lg:sticky lg:top-24";
const lead = "max-w-[34rem] text-body text-pretty text-muted-foreground md:text-h2 md:leading-snug";

export function LandingPage() {
  return (
    <main className="notebook relative overflow-x-clip">
      <ScrollPencil />
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 pt-4 md:px-10 md:pt-6">
        <p className="flex items-center gap-2 font-heading text-h2 leading-none font-bold">
          <span aria-hidden className="flex gap-1">
            <span className="size-2.5 rounded-full bg-bio" />
            <span className="size-2.5 rounded-full bg-phy" />
            <span className="size-2.5 rounded-full bg-chem" />
          </span>
          LearnWithAI
        </p>
        <nav aria-label="Account" className="flex items-center gap-2 md:gap-3">
          <TextSize className="max-md:hidden" />
          <Link
            href="/login"
            className={cn(buttonVariants({ variant: "outline" }), "h-10 rounded-xl border-ink/40 px-4 text-small font-semibold text-ink md:text-body")}
          >
            Log in
          </Link>
          <Link href="/signup" className={cn(buttonVariants(), "press h-10 rounded-xl bg-ink px-4 text-small font-semibold text-white hover:bg-ink/90 md:text-body")}>
            Join
          </Link>
        </nav>
      </header>

      {/* 1. Hero */}
      <section aria-labelledby="hero" className={cn(section, "relative items-center pt-8 md:pt-12 lg:min-h-[calc(100svh-4rem)]")}>
        <Reveal className="flex flex-col gap-6">
          <h1 id="hero" className="relative font-heading text-[2.5rem] leading-[1.02] font-bold text-balance md:text-[3.75rem]">
            An AI teacher that speaks your language: <span className="relative ml-2 inline-block font-hand font-bold text-ink">
              Manglish.
              <HandCircle />
            </span>
            <Sparkle className="twinkle absolute -top-7 right-[8%] max-md:hidden" />
          </h1>
          <p className={lead}>
            Every lesson is taught out loud, in Manglish, <mark className="scribble-mark">with the science words kept in English</mark>. The pen marks the slide as it
            talks, just like a teacher at the board.
          </p>
          <p className="flex max-w-[34rem] items-center gap-3 rounded-2xl border border-ink/25 bg-ink-wash/60 px-4 py-3 text-body text-pretty text-ink" data-testid="meet-pena">
            <PenaPen className="size-12 -rotate-6" />
            <span>
              <strong className="font-semibold">Meet Pena</strong>, our AI teacher: a purple pen that talks you through each lesson in Manglish
              and draws on the slide as it goes.
            </span>
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/lesson/cell" className={cn(buttonVariants(), "press h-12 rounded-xl bg-ink px-6 text-body font-semibold text-white hover:bg-ink/90")}>
              Try a lesson
            </Link>
            <Link
              href="/signup"
              className={cn(buttonVariants({ variant: "outline" }), "lift h-12 rounded-xl border-ink/40 px-6 text-body font-semibold text-ink")}
            >
              Join
            </Link>
          </div>
          <a href="#learn" className="self-start rounded-sm text-body font-semibold text-ink underline underline-offset-4 pen-link focus-visible:outline-3 focus-visible:outline-ring">
            Watch how it works
          </a>
        </Reveal>
        <StickyNote word="Cell" tone="bg-bio-wash text-bio-deep -rotate-6" className="top-[62%] -left-[5.75rem]" />
        <Noted note="watch Pena" noteClass="mb-4">
          <HeroSlide {...hero} />
        </Noted>
      </section>

      <FormulaStrip />

      {/* 2. Diagrams */}
      <section aria-labelledby="diagrams-h" className={cn(section, "relative")}>
        <Reveal className={cn(column, "lg:order-2")}>
          <h2 id="diagrams-h" className={heading}>
            Diagrams that light up as it talks
          </h2>
          <Squiggle />
          <p className={lead}>
            When Pena names a part, that part lights up on the drawing. You hear &ldquo;ribosome&rdquo; and see exactly where it is, so
            the picture and the word stick together.
          </p>
          <Steps items={["Hear it", "See it lit", "Remember it"]} />
        </Reveal>
        <Noted note="Pena lights it up as it's said">
          <DiagramDemo slides={diagramSlides} />
        </Noted>
      </section>

      {/* 3. Learn, don't just watch */}
      <section id="learn" aria-labelledby="learn-h" className={section}>
        <Reveal className={column}>
          <h2 id="learn-h" className={heading}>
            Learn it, don&rsquo;t just watch it
          </h2>
          <Squiggle />
          <p className={lead}>
            The lesson moves on only when you have understood it. Already know a slide? Tap &ldquo;I know this&rdquo;, answer one
            question, and skip ahead.
          </p>
          <Steps items={["Listen", "Check", "Next unlocks"]} />
        </Reveal>
        <Noted note="no skipping, unless you know it">
          <CheckDemo check={check} skip={skip} />
        </Noted>
      </section>

      {/* 4. Raise Hand */}
      <section aria-labelledby="hand-h" className={section}>
        <Reveal className={cn(column, "lg:order-2")}>
          <h2 id="hand-h" className={heading}>
            Raise Hand, any time
          </h2>
          <Squiggle />
          <p className={lead}>
            Stuck in the middle of a lesson? Tap Raise Hand and ask in your own words. The answer comes by voice, worked out on the
            Smartboard. Then the lesson carries on from the same second.
          </p>
          <Steps items={["Tap", "Ask", "Hear it", "Resume"]} />
          <LessonLine />
        </Reveal>
        <Noted note="same second!">
          <RaiseHandDemo
          slide={{ title: ribosomeSlide.title, points: ribosomeSlide.points, start: slideRanges(timings)[5].start + 6 }}
          answer={ribosome}
        />
        </Noted>
      </section>

      {/* 5. Numericals */}
      <section aria-labelledby="calc-h" className={cn(section, "relative")}>
        <Reveal className={column}>
          <h2 id="calc-h" className={heading}>
            Numericals, checked by a calculator
          </h2>
          <Squiggle />
          <p className={lead}>
            Given values, units, the formula, then every step. The final number is worked out by a calculator, not guessed.
          </p>
          <Steps items={["Given", "Formula", "Steps", "Calculator check"]} />
        </Reveal>
        <StickyNote word="Motion" tone="bg-phy-wash text-phy-deep rotate-3" className="top-24 -right-[5.75rem]" />
        <Noted note="calculator, not guesswork">
          <NumericalDemo answer={physics} />
        </Noted>
      </section>

      {/* 6. Study together */}
      <section aria-labelledby="together-h" className={section}>
        <Reveal className={cn(column, "lg:order-2")}>
          <Pilot />
          <h2 id="together-h" className={heading}>
            Study together
          </h2>
          <Squiggle />
          <p className={lead}>
            Invite a classmate to the same lesson. You each get your own questions. When one of you is stuck, talk it through, then
            carry on together.
          </p>
          <Steps items={["Invite", "Own questions", "Talk it through"]} />
        </Reveal>
        <Noted note="talk it through">
          <TogetherDemo />
        </Noted>
      </section>

      {/* 7. Your day */}
      <section aria-labelledby="plan-h" className={section}>
        <Reveal className={column}>
          <h2 id="plan-h" className={heading}>
            Your day, planned
          </h2>
          <Squiggle />
          <p className={lead}>
            Open the app and today&rsquo;s plan is ready. The roadmap shows every chapter: done, in progress, or one to revise.
          </p>
          <Steps items={["Your test", "Your aim", "Today’s plan"]} />
        </Reveal>
        <Noted note="made from your test" className="dog-ear">
          <PlanDemo today={sample.today} chapters={biology} />
        </Noted>
      </section>

      {/* 8. Mistakes */}
      <section aria-labelledby="mistakes-h" className={cn(section, "relative")}>
        <Reveal className={cn(column, "lg:order-2")}>
          <Pilot />
          <h2 id="mistakes-h" className={heading}>
            Mistakes come back
          </h2>
          <Squiggle />
          <p className={lead}>
            A question you missed returns a few days later, and again, until you get it right. Nothing slips through.
          </p>
          <Steps items={["Missed", "Comes back", "Got it"]} />
        </Reveal>
        <StickyNote word="Revise" tone="bg-chem-wash text-chem-deep -rotate-3" className="top-32 -left-[5.75rem]" />
        <Noted note="until it sticks" clip>
          <MistakesDemo question={pick(topicQuestions[1] ?? topicQuestions[0])} />
        </Noted>
      </section>

      {/* 9. Parents */}
      <section aria-labelledby="parents-h" className={section}>
        <Reveal className={column}>
          <h2 id="parents-h" className={heading}>
            For parents
          </h2>
          <Squiggle />
          <p className={lead}>
            A short weekly report: minutes studied, chapters done, and one question to ask your child at dinner.
          </p>
          <Steps items={["Minutes", "Chapters", "One question"]} />
        </Reveal>
        <Noted note="one question for dinner" className="dog-ear">
          <ParentDemo week={sample.week} name={sample.student.name} />
        </Noted>
      </section>

      {/* 10. Teachers */}
      <section aria-labelledby="teachers-h" className={section}>
        <Reveal className={cn(column, "lg:order-2")}>
          <Pilot />
          <h2 id="teachers-h" className={heading}>
            Checked by real teachers
          </h2>
          <Squiggle />
          <p className={lead}>
            The AI teaches, but people will stand behind every lesson. From the pilot, a subject teacher checks each one before
            students see it, and a mentor steps in when a student is struggling.
          </p>
        </Reveal>
        <Noted note="real people">
          <Teachers />
        </Noted>
      </section>

      <FormulaStrip />

      {/* 11. Beta */}
      <section id="beta" aria-labelledby="beta-h" className={cn(section, "relative scroll-mt-6")}>
        <Reveal className={column}>
          <h2 id="beta-h" className={heading}>
            Join the free beta
          </h2>
          <Squiggle />
          <p className={lead}>Starting April 2027, for Class 11 and 12 students in Kerala.</p>
          <div className="flex items-end gap-3">
            <Pencil className="bob" />
            <Sparkle className="twinkle mb-6" />
          </div>
        </Reveal>
        <StickyNote word="See you!" tone="bg-ink-wash text-ink rotate-6" className="top-16 -right-[5.75rem]" />
        <div className="dog-ear">
          <BetaForm />
        </div>
      </section>

      <footer className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 border-t border-line px-5 py-8 md:px-10">
        <p className="text-small text-muted-foreground md:text-body">LearnWithAI. Lessons in Manglish, science in English.</p>
        <nav aria-label="Footer" className="flex gap-5 text-small font-semibold md:text-body">
          <Link href="/lesson/cell" className="pen-link underline underline-offset-4">
            Try a lesson
          </Link>
          <Link href={HOME} className="pen-link underline underline-offset-4">
            Home
          </Link>
        </nav>
      </footer>
    </main>
  );
}

function Pilot() {
  return (
    <p className="self-start rounded-full border border-ink/50 bg-ink-wash px-3 py-0.5 text-small font-semibold text-ink">Coming in pilot</p>
  );
}

/** A demo with its handwritten margin note above it. */
function Noted({ note, noteClass, className, clip, children }: { note: string; noteClass?: string; className?: string; clip?: boolean; children: React.ReactNode }) {
  return (
    <div className={cn("noted relative flex min-w-0 flex-col gap-1", className)}>
      {clip && <PaperClip className="absolute top-3 left-6 z-10 -rotate-12" />}
      <MarginNote className={noteClass}>{note}</MarginNote>
      {children}
    </div>
  );
}
