import { cn } from "@/lib/utils";

const penIn = (color = "var(--ink)") => ({ fill: "none", stroke: color, strokeLinecap: "round", strokeLinejoin: "round" }) as const;

export type StopState = "done" | "now" | "next";

/** Where a stop is on the day's path, drawn with the same pen as the marks on the slides. */
export function Stop({
  state,
  className,
  color = "var(--ink)",
  style,
}: {
  state: StopState;
  className?: string;
  color?: string;
  style?: React.CSSProperties;
}) {
  const pen = penIn(color);
  return (
    <svg viewBox="0 0 48 48" aria-hidden className={cn("size-12 shrink-0", className)} style={style}>
      {state === "now" ? (
        <>
          <path d="M24 4C36 3 45 12 44 24S35 45 23 44 3 35 4 23 13 4 26 5" {...pen} strokeWidth={3.5} />
          <circle cx={24} cy={24} r={11} fill={color} />
        </>
      ) : (
        <path d="M25 10C33 10 39 16 38 25S32 39 23 38 9 32 10 23 17 10 27 11" {...pen} strokeWidth={3.5} />
      )}
      {state === "done" && <path d="M16 25C19 27 21 30 22 32 25 24 31 16 40 8" {...pen} strokeWidth={4.5} />}
    </svg>
  );
}

/** The line to the next stop: solid where the student has been, dashed where they have not. */
export function Path({ travelled, color }: { travelled: boolean; color?: string }) {
  const style = {
    ...penIn(color),
    strokeWidth: 4,
    strokeDasharray: travelled ? undefined : "2 14",
    vectorEffect: "non-scaling-stroke",
  } as const;
  return (
    <>
      <svg viewBox="0 0 20 100" preserveAspectRatio="none" aria-hidden className="absolute top-13 left-3.5 h-[calc(100%-3.5rem)] w-5 overflow-visible lg:hidden">
        <path d="M10 0C3 25 4 35 10 52S16 80 10 100" {...style} />
      </svg>
      <svg
        viewBox="0 0 100 20"
        preserveAspectRatio="none"
        aria-hidden
        className={cn("absolute top-3.5 left-14 hidden h-5 w-[calc(100%-4rem)] overflow-visible lg:block", travelled && "ink-write")}
      >
        <path d="M0 10C20 0 35 2 52 10S82 18 100 10" {...style} />
      </svg>
    </>
  );
}
