import { Stop } from "@/components/roadmap-line";
import { cn } from "@/lib/utils";

export type Status = "done" | "doing" | "todo" | "revise";

export const STATUS_WORD: Record<Status, string> = {
  done: "Done",
  doing: "In progress",
  todo: "Not started",
  revise: "Revise",
};


/** Drawn with the same pen as the roadmap. Always shown with its word, never by shape alone. */
export function StatusMark({ status, className, color = "var(--ink)" }: { status: Status; className?: string; color?: string }) {
  if (status !== "revise") {
    return <Stop state={status === "done" ? "done" : status === "doing" ? "now" : "next"} className={className} color={color} />;
  }
  const pen = { fill: "none", stroke: color, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  return (
    <svg viewBox="0 0 48 48" aria-hidden className={cn("size-12 shrink-0", className)}>
      {/* Round again: most of a circle, with an arrowhead where it ends. */}
      <path d="M36 17C32 11 25 9 18 12S9 23 11 30 21 40 29 38 38 31 38 25" {...pen} strokeWidth={3.5} />
      <path d="M28 17L37 18 38 9" {...pen} strokeWidth={3.5} />
    </svg>
  );
}

/** A chapter's status from its topics' statuses. */
export function chapterStatus(topics: Status[]): Status {
  if (topics.includes("revise")) return "revise";
  if (topics.length && topics.every((s) => s === "done")) return "done";
  return topics.some((s) => s !== "todo") ? "doing" : "todo";
}
