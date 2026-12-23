"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ArrowRight, RotateCcw } from "lucide-react";
import { WALK } from "@/lib/nav";
import { cn } from "@/lib/utils";

const KEY = "presenter-walk";
/** What the walk clears on Reset: this tab's test, stage and consent choices. */
export const WALK_STATE = ["test:last", "start:stage", "start:test", "presenter-walk"];

/**
 * Presenter only: a small bar that walks through the whole story in order. It appears with
 * ?presenter=1 and stays on for the rest of this tab. It saves nothing anywhere else.
 */
export function PresenterWalk() {
  const here = usePathname();
  const router = useRouter();
  const [on, setOn] = useState(false);

  useEffect(() => {
    const asked = new URLSearchParams(location.search).get("presenter") === "1";
    if (asked) sessionStorage.setItem(KEY, "1");
    const next = asked || sessionStorage.getItem(KEY) === "1";
    queueMicrotask(() => setOn(next));
  }, [here]);

  // Room at the bottom of the page, so the bar never covers its last line.
  useEffect(() => {
    const room = on && !here.startsWith("/lesson");
    document.body.style.paddingBottom = room ? "4.5rem" : "";
  }, [on, here]);

  if (!on) return null;
  // On the lesson: only a small tab at the top edge, so the slide, its controls and Raise Hand stay clear.
  if (here.startsWith("/lesson")) {
    const nextHere = WALK[WALK.findLastIndex((s) => s.href === here) + 1];
    return nextHere ? (
      <button
        type="button"
        data-testid="walk-next"
        onClick={() => router.push(`${nextHere.href}?presenter=1`)}
        className="fixed top-0 left-1/2 z-40 flex h-6 -translate-x-1/2 items-center gap-1 rounded-b-lg bg-ink px-2.5 text-[0.75rem] font-semibold text-white"
      >
        Next step <ArrowRight className="size-3.5" />
      </button>
    ) : null;
  }
  const at = WALK.findLastIndex((s) => s.href === here);
  const next = WALK[at + 1];
  const go = (href: string) => router.push(`${href}?presenter=1`);
  const reset = () => {
    for (const key of WALK_STATE) sessionStorage.removeItem(key);
    sessionStorage.setItem(KEY, "1");
    go(WALK[0].href);
  };

  return (
    <div
      data-testid="walk"
      className={cn(
        "fixed bottom-3 z-40 flex max-w-[calc(100vw-1.5rem)] items-center gap-2 rounded-2xl border border-ink/30 bg-card/95 p-1.5 pl-3 shadow-lift backdrop-blur",
        "left-1/2 -translate-x-1/2",
      )}
    >
      <p className="min-w-0 truncate text-small font-semibold text-ink max-md:max-w-[9rem]" data-testid="walk-caption">
        {at >= 0 ? `${at + 1}/${WALK.length}: ${WALK[at].caption}` : "Presenter"}
      </p>
      <button type="button" onClick={reset} aria-label="Reset the walk" className="grid size-9 shrink-0 place-items-center rounded-xl text-muted-foreground hover:bg-secondary">
        <RotateCcw className="size-4" />
      </button>
      {next ? (
        <button
          type="button"
          data-testid="walk-next"
          onClick={() => go(next.href)}
          className="flex h-9 shrink-0 items-center gap-1 rounded-xl bg-ink px-3 text-small font-semibold text-white hover:bg-ink/90"
        >
          {at >= 0 ? "Next step" : "Start"} <ArrowRight className="size-4" />
        </button>
      ) : (
        <span className="px-2 text-small font-semibold text-muted-foreground">The end</span>
      )}
    </div>
  );
}
