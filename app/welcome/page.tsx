import { GoTo, lead } from "@/components/sample-screen";
import { SampleLabel } from "@/components/sample-label";
import { TextSize } from "@/components/text-size";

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
    <main className="mx-auto flex min-h-dvh w-full max-w-6xl flex-col gap-6 px-5 py-4 md:gap-8 md:px-10 md:py-6">
      <header className="flex items-center justify-between gap-4">
        <p className="flex items-center gap-2 font-heading text-h2 leading-none font-bold">
          <span aria-hidden className="flex gap-1">
            <span className="size-2.5 rounded-full bg-bio" />
            <span className="size-2.5 rounded-full bg-phy" />
            <span className="size-2.5 rounded-full bg-chem" />
          </span>
          LearnWithAI
        </p>
        <div className="flex items-center gap-3">
          <SampleLabel />
          <TextSize className="max-md:hidden" />
        </div>
      </header>
      <div className="enter grid flex-1 content-center items-center gap-8 lg:grid-cols-2 lg:gap-16">
        <section className="flex flex-col gap-5 md:gap-8">
          <h1 className="font-heading text-[2.75rem] leading-none font-semibold text-balance md:text-[4rem]">
            Stuck in a lesson? Raise your hand.
          </h1>
          <p className={lead}>NEET lessons in Manglish that stop for your doubts, then carry on from the same second.</p>
          <nav aria-label="Start" className="flex flex-wrap gap-3">
            <GoTo href="/signup">Create account</GoTo>
            <GoTo href="/login" quiet>Log in</GoTo>
          </nav>
        </section>
        <div className="flex flex-col gap-6">
          <LessonLine />
          <ul aria-label="Subjects" className="flex flex-wrap justify-center gap-2.5">
            {(
              [
                ["Biology", "bg-bio-wash text-bio-deep"],
                ["Physics", "bg-phy-wash text-phy-deep"],
                ["Chemistry", "bg-chem-wash text-chem-deep"],
              ] as const
            ).map(([name, colour]) => (
              <li key={name} className={`rounded-full px-4 py-1.5 text-body font-semibold ${colour}`}>
                {name}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </main>
  );
}
