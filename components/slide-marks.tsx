"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { annotate } from "rough-notation";
import type { Mark } from "@/lib/marks";
import { cn } from "@/lib/utils";

const DRAW_SECONDS = 0.7;
// A mark reached by playing is drawn. One already passed (after a seek, refresh or resume)
// appears finished.
const FRESH_SECONDS = 0.4;

type Props = {
  points: string[];
  marks: Mark[];
  time: number;
  /** The note above the points on every screen, for a slide that shares its width with a diagram. */
  stacked?: boolean;
};

/** A slide's points and handwritten note. Everything drawn depends only on `time`. */
export function MarkedPoints({ points, marks, time, stacked = false }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const noteRef = useRef<HTMLParagraphElement>(null);
  const drawn = (m: Mark) => m.at <= time;
  const fresh = (m: Mark) => time - m.at < FRESH_SECONDS;
  const note = marks.find((m) => m.type === "write");
  const arrow = marks.find((m) => m.type === "arrow");

  return (
    <div
      ref={rootRef}
      data-testid="marks"
      data-drawn={marks.filter(drawn).length}
      className={cn(
        "relative flex flex-col-reverse gap-5 max-md:[@media(max-height:700px)]:gap-2",
        stacked ? "md:gap-[min(1.25rem,2.4vh)]" : "md:flex-row md:items-end md:justify-between md:gap-12",
      )}
    >
      <ul
        className={cn(
          "flex flex-col gap-3 text-[1.375rem] leading-tight font-medium max-md:[@media(max-height:700px)]:gap-1.5 max-md:[@media(max-height:700px)]:text-[1.125rem] md:gap-[min(1rem,1.8vh)] md:text-[min(var(--text-slide-point),4.4vh)]",
          // Sharing the slide with a diagram: a little smaller, so the words still fit beside it.
          stacked && "max-md:text-[1.25rem] md:gap-[min(0.75rem,1.4vh)] md:text-[min(var(--text-slide-point),3.7vh)]",
        )}
      >
        {points.map((point, i) => (
          <li key={point}>
            {split(point, marks.filter((m) => m.type !== "write" && m.point === i)).map(
              ({ text, marks: own }, n) =>
                own.length ? (
                  <Marked
                    key={n}
                    words={text}
                    // Room for the line, so it does not touch the next word.
                    roomy={own.some((m) => m.type === "circle" || m.type === "box")}
                  >
                    {(target) =>
                      own.map(
                        (m) =>
                          m.type !== "arrow" &&
                          m.type !== "write" &&
                          drawn(m) && <Rough key={m.type} target={target} type={m.type} animate={fresh(m)} />,
                      )
                    }
                  </Marked>
                ) : (
                  text
                ),
            )}
          </li>
        ))}
      </ul>
      {note?.type === "write" && (
        // Always takes up its space, so nothing moves when it is written.
        <p
          ref={noteRef}
          aria-hidden={!drawn(note)}
          className={cn(
            "shrink-0 self-end font-hand text-[1.375rem] leading-tight text-ink max-md:[@media(max-height:700px)]:text-[1.25rem] md:max-w-[22rem] md:text-[min(2rem,5vh)]",
            stacked ? "md:text-[min(2rem,4vh)]" : "md:pb-[min(2rem,4vh)]",
          )}
        >
          <Written key={String(drawn(note))} text={note.text} shown={drawn(note)} animate={fresh(note)} />
        </p>
      )}
      {arrow?.type === "arrow" && drawn(arrow) && (
        <Arrow root={rootRef} from={noteRef} to={arrow.words} animate={fresh(arrow)} />
      )}
    </div>
  );
}

/** Cuts a point into plain text and marked words. */
function split(point: string, marks: Mark[]) {
  const parts: { text: string; marks: Mark[] }[] = [];
  const words = [...new Set(marks.map((m) => ("words" in m ? m.words : "")))].sort(
    (a, b) => point.indexOf(a) - point.indexOf(b),
  );
  let rest = point;
  for (const w of words) {
    const i = rest.indexOf(w);
    if (i > 0) parts.push({ text: rest.slice(0, i), marks: [] });
    parts.push({ text: w, marks: marks.filter((m) => "words" in m && m.words === w) });
    rest = rest.slice(i + w.length);
  }
  if (rest) parts.push({ text: rest, marks: [] });
  return parts;
}

type MarkedProps = {
  words: string;
  roomy: boolean;
  children: (target: RefObject<HTMLSpanElement | null>) => React.ReactNode;
};

// The library adds its drawing next to the words, inside this wrapper. So the drawing
// moves with them, and never gets between elements that React manages.
function Marked({ words, roomy, children }: MarkedProps) {
  const target = useRef<HTMLSpanElement>(null);
  return (
    <span className={cn("relative inline-block", roomy && "mx-[0.2em]")}>
      <span ref={target} data-words={words}>
        {words}
      </span>
      {children(target)}
    </span>
  );
}

type RoughProps = {
  target: RefObject<HTMLElement | null>;
  type: "underline" | "circle" | "box" | "highlight";
  animate: boolean;
};

const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Pen on `target`. Draws when it mounts and rubs out when it unmounts. It redraws itself on a resize. */
export function Rough({ target, type, animate }: RoughProps) {
  const [animated] = useState(animate); // decided once, when the mark appears
  useEffect(() => {
    const words = target.current!;
    const style = getComputedStyle(words);
    const size = parseFloat(style.fontSize);
    const mark = annotate(words, {
      type,
      color: style.getPropertyValue(type === "highlight" ? "--ink-wash" : "--ink"),
      strokeWidth: Math.max(2, size * 0.07),
      padding: type === "underline" ? 0 : type === "circle" ? [size * 0.16, size * 0.16 + words.offsetWidth * 0.05] : size * 0.1,
      iterations: type === "highlight" ? 1 : 2,
      animate: animated && !reducedMotion(),
      animationDuration: DRAW_SECONDS * 1000,
    });
    mark.show();
    return () => mark.remove();
  }, [target, type, animated]);
  return null;
}

function Written({ text, shown, animate }: { text: string; shown: boolean; animate: boolean }) {
  const [animated] = useState(animate);
  return (
    <span className={cn("relative inline-block", !shown && "invisible")}>
      <span className={cn("inline-block", shown && animated && "ink-write")}>{text}</span>
      {/* Follows the edge of the writing, only while it is written live. */}
      {shown && animated && <Pen />}
    </span>
  );
}

function Pen() {
  return (
    <svg data-testid="pen" viewBox="0 0 24 24" aria-hidden className="pen-follow absolute bottom-[0.15em] left-0 size-[0.9em] text-ink">
      <path d="M3 21l1.5-5L16 4.5a2.1 2.1 0 0 1 3 3L7.5 19 3 21z" fill="var(--ink-wash)" stroke="currentColor" strokeWidth={1.8} strokeLinejoin="round" />
      <path d="M14 6.5l3 3" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" />
    </svg>
  );
}

type ArrowProps = {
  root: RefObject<HTMLDivElement | null>;
  from: RefObject<HTMLParagraphElement | null>;
  to: string;
  animate: boolean;
};

function Arrow({ root, from, to, animate }: ArrowProps) {
  const [animated] = useState(animate);
  const [shape, setShape] = useState({ line: "", head: "", width: 3 });

  // Not a layout effect: when a whole new slide appears, the slide around this one is not
  // ready to measure until after those have run.
  useEffect(() => {
    // Held here, not read from the refs later: those are emptied as the slide closes, when
    // one last measurement can still arrive.
    const box = root.current!;
    const note = from.current!;
    const measure = () => {
      const o = box.getBoundingClientRect();
      const a = note.getBoundingClientRect();
      const target = [...box.querySelectorAll<HTMLElement>("[data-words]")].find((e) => e.dataset.words === to)!;
      const b = target.getBoundingClientRect();
      const size = parseFloat(getComputedStyle(target).fontSize);
      // From under the note when it is above the words (phones), else from its left side.
      const above = a.bottom < b.top;
      const start = above
        ? { x: a.left + a.width * 0.85, y: a.bottom + size * 0.1 }
        : { x: a.left - size * 0.25, y: a.top + size * 0.7 };
      let end = { x: b.right + size * 0.45, y: b.top + b.height / 2 };
      let bend = above
        ? { x: start.x, y: end.y }
        : { x: (start.x + end.x) / 2, y: Math.min(start.y, end.y) - size * 0.6 };
      // No room to come in from the right, so point straight down at the words.
      if (above && start.x < end.x + size * 0.8) {
        end = { x: Math.min(start.x, b.right - size), y: b.top - size * 0.05 };
        bend = { x: start.x, y: (start.y + end.y) / 2 };
      }
      const angle = Math.atan2(end.y - bend.y, end.x - bend.x);
      const at = (p: { x: number; y: number }) => `${(p.x - o.left).toFixed(1)} ${(p.y - o.top).toFixed(1)}`;
      const wing = (turn: number) =>
        at({ x: end.x - size * 0.42 * Math.cos(angle + turn), y: end.y - size * 0.42 * Math.sin(angle + turn) });
      setShape({
        line: `M${at(start)} Q${at(bend)} ${at(end)}`,
        head: `M${wing(0.5)} L${at(end)} L${wing(-0.55)}`,
        width: Math.max(2, size * 0.07),
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    observer.observe(note);
    return () => observer.disconnect();
  }, [root, from, to]);

  return (
    <svg aria-hidden data-testid="arrow" className="pointer-events-none absolute inset-0 size-full overflow-visible">
      <g fill="none" stroke="var(--ink)" strokeWidth={shape.width} strokeLinecap="round" strokeLinejoin="round">
        <path d={shape.line} pathLength={1} className={cn(animated && "ink-draw")} />
        <path d={shape.head} pathLength={1} className={cn(animated && "ink-draw [animation-delay:450ms]")} />
      </g>
    </svg>
  );
}
