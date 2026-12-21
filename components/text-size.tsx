"use client";

import { useEffect, useSyncExternalStore } from "react";
import { ALargeSmall } from "lucide-react";
import { cn } from "@/lib/utils";

const KEY = "text-size";
const CHANGED = "text-size-changed";

/** Runs before the first paint. The presenter link always starts large, without saving it. */
export const TEXT_SIZE_SCRIPT = `try{var l=localStorage.getItem("${KEY}")==="large"||new URLSearchParams(location.search).get("presenter")==="1";if(l)document.documentElement.dataset.text="large"}catch(e){}`;

const isLarge = () => document.documentElement.dataset.text === "large";

function setLarge(large: boolean) {
  if (large) document.documentElement.dataset.text = "large";
  else delete document.documentElement.dataset.text;
  try {
    localStorage.setItem(KEY, large ? "large" : "normal");
  } catch {
    // Storage can be blocked. It still works until the page is closed.
  }
  window.dispatchEvent(new Event(CHANGED));
}

const subscribe = (changed: () => void) => {
  window.addEventListener(CHANGED, changed);
  return () => window.removeEventListener(CHANGED, changed);
};

const typing = (target: EventTarget | null) =>
  target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));

/** "Large text" for the projector. The L key does the same, except while typing. */
export function TextSize({ className }: { className?: string }) {
  const large = useSyncExternalStore(subscribe, isLarge, () => false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "l" || e.metaKey || e.ctrlKey || e.altKey || e.repeat || typing(e.target)) return;
      setLarge(!isLarge());
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <button
      type="button"
      aria-pressed={large}
      onClick={() => setLarge(!large)}
      title="Large text (L)"
      className={cn(
        "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-line px-3 text-small font-semibold text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-3 focus-visible:outline-ring aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background",
        className,
      )}
    >
      <ALargeSmall aria-hidden className="size-4" />
      Large text
    </button>
  );
}
