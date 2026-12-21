"use client";

import { useInView } from "@/components/landing/use-in-view";
import { cn } from "@/lib/utils";

/** The section's one entrance: its children rise in, in turn, when it scrolls into view. */
export function Reveal({ className, children }: { className?: string; children: React.ReactNode }) {
  const [ref, seen] = useInView<HTMLDivElement>(0.2);
  return (
    <div ref={ref} data-seen={seen} className={cn(className, seen ? "enter" : "reveal-wait")}>
      {children}
    </div>
  );
}
