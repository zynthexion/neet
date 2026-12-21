"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import type { Usage } from "@/lib/usage";

// For Jino only: ?cost=1 turns it on for this tab, ?cost=0 turns it off.
// Never on the presenter link, so it cannot appear in front of investors.
const KEY = "usage-bar";
const CHANGED = "usage-bar-changed";

const subscribe = (changed: () => void) => {
  window.addEventListener(CHANGED, changed);
  return () => window.removeEventListener(CHANGED, changed);
};
const wanted = () => {
  const params = new URLSearchParams(location.search);
  if (params.get("presenter") === "1") return false;
  return sessionStorage.getItem(KEY) === "on";
};

function setWanted(on: boolean) {
  if (on) sessionStorage.setItem(KEY, "on");
  else sessionStorage.removeItem(KEY);
  window.dispatchEvent(new Event(CHANGED));
}

const n = (x: number) => Math.round(x).toLocaleString("en-IN");
const ist = (ms: number) =>
  new Date(ms).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" });

export function UsageBar() {
  const shown = useSyncExternalStore(subscribe, wanted, () => false);
  const [usage, setUsage] = useState<Usage | null>(null);

  // The address can turn it on or off.
  useEffect(() => {
    const cost = new URLSearchParams(location.search).get("cost");
    if (cost === "1" || cost === "0") setWanted(cost === "1");
  }, []);

  // Moves the page down by the bar's height while it is shown.
  useEffect(() => {
    if (shown) document.documentElement.dataset.usage = "";
    else delete document.documentElement.dataset.usage;
  }, [shown]);

  // Asks the server every 3 seconds, only while shown.
  useEffect(() => {
    if (!shown) return;
    let stop = false;
    const load = () =>
      fetch("/api/usage", { cache: "no-store" })
        .then((r) => r.json() as Promise<Usage>)
        .then((u) => !stop && setUsage(u))
        .catch(() => {});
    void load();
    const timer = setInterval(load, 3000);
    return () => {
      stop = true;
      clearInterval(timer);
    };
  }, [shown]);

  if (!shown) return null;
  const tokens = usage ? usage.chat.input + usage.chat.output : 0;
  return (
    <aside
      aria-label="AI usage, for the team"
      data-testid="usage-bar"
      className="fixed inset-x-0 top-0 z-50 flex h-(--usage-h) items-center gap-4 overflow-x-auto bg-[#1F1A3A] px-4 text-small whitespace-nowrap text-white"
    >
      {usage ? (
        <p className="flex-1">
          <span className="font-semibold">AI use since {ist(usage.since)} IST:</span> chat {n(tokens)} tokens in{" "}
          {usage.chat.calls} {usage.chat.calls === 1 ? "call" : "calls"} ({n(usage.chat.input)} in, {n(usage.chat.output)} out),
          voice {n(usage.voice.chars)} characters, listening {usage.listening.seconds.toFixed(0)} s.{" "}
          <span className="font-semibold">
            {usage.cost === null
              ? "Add rates in lib/ai-rates.ts to see ₹."
              : `About ₹${usage.cost.toFixed(2)} (${usage.ratesSet} of ${usage.ratesTotal} rates set).`}
          </span>{" "}
          <span className="text-white/60">Saved answers and narration cost nothing.</span>
        </p>
      ) : (
        <p className="flex-1">Loading AI use…</p>
      )}
      <button
        type="button"
        onClick={() => fetch("/api/usage", { method: "DELETE" }).then((r) => r.json()).then(setUsage)}
        className="rounded-md px-2 py-0.5 font-semibold text-white/80 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-white"
      >
        Reset
      </button>
      <button
        type="button"
        onClick={() => setWanted(false)}
        className="rounded-md px-2 py-0.5 font-semibold text-white/80 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-white"
      >
        Hide
      </button>
    </aside>
  );
}
