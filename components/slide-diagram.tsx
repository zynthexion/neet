"use client";

import { useLayoutEffect, useRef } from "react";
import type { PlayerSlide } from "@/lib/lesson";
import { cn } from "@/lib/utils";

// A part lit by playing fades in. One already passed (after a seek, refresh or resume) is just lit.
const FRESH_SECONDS = 0.4;

type Props = { figure: NonNullable<PlayerSlide["figure"]>; time: number; className?: string };

/**
 * The slide's diagram for this moment, with the parts the narration has reached lit up.
 * Like the marks, everything shown depends only on `time`.
 */
export function SlideDiagram({ figure, time, className }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const { diagrams, parts, svgs } = figure;
  const index = Math.max(0, diagrams.findLastIndex((d) => d.at <= time));
  const shown = diagrams[index];
  // Lit since this diagram came up, so a diagram shown again starts clean.
  const lit = parts.filter((p) => p.at >= shown.at && p.at <= time);
  const litKey = lit.map((p) => `${p.id}:${time - p.at < FRESH_SECONDS ? "fresh" : "on"}`).join(" ");

  useLayoutEffect(() => {
    const root = ref.current!;
    root.querySelectorAll("[data-lit]").forEach((e) => e.removeAttribute("data-lit"));
    for (const entry of litKey ? litKey.split(" ") : []) {
      const [id, state] = entry.split(":");
      for (const target of [id, `label-${id}`]) root.querySelector(`[id="${target}"]`)?.setAttribute("data-lit", state);
    }
  }, [litKey, index]);

  return (
    <div
      ref={ref}
      // A new element for each change of diagram, so it fades in and starts clean.
      key={index}
      data-testid="diagram"
      data-diagram={shown.name}
      data-lit-parts={lit.map((p) => p.id).join(" ")}
      className={cn("slide-diagram", time - shown.at < FRESH_SECONDS && time >= shown.at && "diagram-in", className)}
      dangerouslySetInnerHTML={{ __html: svgs[shown.name] }}
    />
  );
}
