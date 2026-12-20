import { GoTo, lead } from "@/components/sample-screen";
import { SampleLabel } from "@/components/sample-label";

const pen = { fill: "none", stroke: "var(--ink)", strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 5 } as const;

/** One lesson, drawn as a line: it stops for a doubt, then carries on from the same point. */
function LessonLine() {
  return (
    <figure>
      <svg viewBox="0 0 600 270" role="img" aria-label="A lesson stops for a doubt, then carries on from the same place." className="ink-write w-full">
        <path d="M12 206C70 198 130 212 188 206S262 203 292 206" {...pen} />
        <path d="M292 206C222 160 206 62 296 50S382 158 300 203" {...pen} strokeDasharray="1 13" />
        <path d="M308 206C360 211 420 200 480 206S550 209 584 205" {...pen} />
        <path d="M566 190C574 196 580 201 586 205 579 210 572 215 565 222" {...pen} />
        <circle cx={299} cy={206} r={13} fill="var(--ink)" />
        <g className="font-hand" fill="var(--ink)" fontSize={30}>
          <text x={12} y={252}>Lesson</text>
          <text x={299} y={252} textAnchor="middle">Stop here</text>
          <text x={588} y={252} textAnchor="end">Carry on</text>
          <text x={299} y={112} textAnchor="middle">Doubt</text>
          <text x={299} y={144} textAnchor="middle">cleared</text>
        </g>
      </svg>
    </figure>
  );
}

export default function WelcomePage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[110rem] flex-col gap-6 px-5 py-5 md:gap-8 md:px-14 md:py-8">
      <header className="flex items-center justify-between gap-4">
        <p className="font-heading text-2xl leading-none font-bold md:text-4xl">LearnWithAI</p>
        <SampleLabel />
      </header>
      <div className="grid flex-1 content-center items-center gap-8 lg:grid-cols-2 lg:gap-16">
        <section className="flex flex-col gap-5 md:gap-8">
          <h1 className="font-heading text-[clamp(2.75rem,min(6vw,11vh),7rem)] leading-[0.98] font-bold text-balance">
            Stuck in a lesson? Raise your hand.
          </h1>
          <p className={lead}>NEET lessons in Manglish that stop for your doubts, then carry on from the same second.</p>
          <nav aria-label="Start" className="flex flex-wrap gap-3 md:gap-5">
            <GoTo href="/signup">Create account</GoTo>
            <GoTo href="/login" quiet>Log in</GoTo>
          </nav>
        </section>
        <LessonLine />
      </div>
    </main>
  );
}
