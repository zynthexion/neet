import type { Board } from "@/lib/doubt";

const STEP_GAP_MS = 900;

/** The steps are written on one after another, the way a teacher would. */
export function Smartboard({ board }: { board: Board }) {
  return (
    <section
      aria-label="Smartboard"
      // First on a phone, where the answer text would push it off the screen.
      className="flex flex-col gap-4 rounded-3xl max-lg:order-first bg-primary p-5 text-primary-foreground md:gap-[2.5vh] md:p-10"
    >
      <h3 className="font-heading text-[clamp(1.5rem,min(3vw,5vh),3.25rem)] leading-tight font-bold">
        {board.title}
      </h3>
      <ol className="flex flex-col gap-3 text-[clamp(1.25rem,min(2.4vw,4vh),2.5rem)] leading-tight font-medium md:gap-[2vh]">
        {board.steps.map((step, i) => (
          <li
            key={i}
            className="board-step flex gap-4"
            style={{ animationDelay: `${300 + i * STEP_GAP_MS}ms` }}
          >
            <span className="w-[1ch] shrink-0 font-heading font-bold">{i + 1}</span>
            <span>{step}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
