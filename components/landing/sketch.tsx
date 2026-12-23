// Hand-drawn bits for the landing page, all in our purple pen. Decoration only: hidden from
// screen readers, because the same things are said in the text.
import { cn } from "@/lib/utils";

const pen = { fill: "none", stroke: "var(--ink)", strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** A wobbly underline under a section heading. It draws itself when the section enters (CSS). */
export function Squiggle({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 220 14" className={cn("squiggle -mt-2 h-3.5 w-44 md:w-56", className)}>
      <path pathLength={1} d="M3 9C30 4 52 11 78 7S128 3 152 8 196 10 217 5" {...pen} strokeWidth={3.5} />
    </svg>
  );
}

/** A loose pen circle around a word. Put it inside a `relative` inline element. */
export function HandCircle() {
  return (
    <svg aria-hidden viewBox="0 0 200 80" preserveAspectRatio="none" className="pointer-events-none absolute -inset-x-[8%] -inset-y-[18%] h-[136%] w-[116%]">
      <path d="M150 12C112 2 40 4 16 26S12 70 76 75 192 66 192 40 160 8 110 9" {...pen} strokeWidth={2.5} />
    </svg>
  );
}

/** A short handwritten note with a small arrow pointing down at what it is about. */
export function MarginNote({ children, className }: { children: string; className?: string }) {
  return (
    <p aria-hidden data-note className={cn("flex items-end gap-1 self-end font-hand text-[1.25rem] leading-none text-ink md:text-[1.5rem]", className)}>
      <span className="-rotate-3">{children}</span>
      <svg viewBox="0 0 40 40" className="size-8 shrink-0 translate-y-3 md:size-9">
        <path d="M6 6C20 8 30 16 31 32" {...pen} strokeWidth={2.5} />
        <path d="M24 27L31 34 36 26" {...pen} strokeWidth={2.5} />
      </svg>
    </p>
  );
}

/** A four-pointed sparkle, drawn by hand. */
export function Sparkle({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 40 40" className={cn("pointer-events-none size-8", className)}>
      <path d="M20 4C21 14 24 18 36 20 24 22 21 26 20 36 19 26 16 22 4 20 16 18 19 14 20 4Z" {...pen} strokeWidth={2.2} />
    </svg>
  );
}

/** A pencil, scribbled. */
export function Pencil({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 64 64" className={cn("pointer-events-none size-12", className)}>
      <path d="M12 52L16 38 44 10C47 7 52 8 54 11S56 17 53 20L25 48Z" {...pen} strokeWidth={2.5} />
      <path d="M16 38L25 48M40 14L50 24M12 52L20 50" {...pen} strokeWidth={2.5} />
      <path d="M30 58C36 55 42 60 50 56" {...pen} strokeWidth={2} />
    </svg>
  );
}

/** A paper clip holding a card, bent from one line. */
export function PaperClip({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 64" className={cn("pointer-events-none h-14 w-5", className)}>
      <path d="M8 22V50C8 57 18 57 18 50V12C18 3 4 3 4 12V44" {...pen} stroke="var(--muted-foreground)" strokeWidth={2.5} />
    </svg>
  );
}

/** A small sticky note with one handwritten word, stuck in the page margin on wide screens. */
export function StickyNote({ word, tone, className }: { word: string; tone: string; className?: string }) {
  return (
    <p aria-hidden data-sticky className={cn("sticky-note absolute hidden w-[5.5rem] p-2.5 font-hand text-[1.25rem] leading-none shadow-[2px_3px_0_rgb(0_0_0/0.08)]", tone, className)}>
      {word}
    </p>
  );
}

/**
 * Pena, the purple pen: our AI teacher's character on the landing page. A pen with no face.
 * While a slide plays (`talking`), sound waves pulse beside the nib.
 */
export function PenaPen({ talking = false, className }: { talking?: boolean; className?: string }) {
  return (
    <svg aria-hidden data-pena data-talking={talking} viewBox="0 0 60 60" className={cn("pointer-events-none size-10 shrink-0", className)}>
      <path d="M14.5 32.5L42.5 4.5 49.5 11.5 21.5 39.5Z" {...pen} fill="var(--ink-wash)" strokeWidth={2.5} />
      <path d="M34.5 12.5L41.5 19.5M40 7L47 14" {...pen} strokeWidth={2.2} />
      <path d="M14.5 32.5L10 44 21.5 39.5Z" {...pen} fill="var(--ink)" strokeWidth={2.2} />
      <g className={cn("pena-waves", talking && "pena-talk")}>
        <path d="M17.7 41.9A8 8 0 0 1 15.1 50.1" {...pen} strokeWidth={2.2} />
        <path d="M22.6 40.6A13 13 0 0 1 18.4 54" {...pen} strokeWidth={2.2} />
        <path d="M27.4 39.3A18 18 0 0 1 21.6 57.8" {...pen} strokeWidth={2.2} />
      </g>
    </svg>
  );
}
