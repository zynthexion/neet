"use client";

import { useState } from "react";
import { Tabs } from "@base-ui/react/tabs";

export type View = "today" | "roadmap";

type Props = { initial: View; label: React.ReactNode; intro: React.ReactNode; today: React.ReactNode; roadmap: React.ReactNode };

/** Today's plan, or the whole roadmap. The choice is kept in the address, so a link can open either. */
export function HomeTabs({ initial, label, intro, today, roadmap }: Props) {
  const [view, setView] = useState<View>(initial);
  return (
    <Tabs.Root
      value={view}
      onValueChange={(next: View) => {
        setView(next);
        history.replaceState(null, "", next === "roadmap" ? "/home?view=roadmap" : "/home");
      }}
      className="flex flex-1 flex-col gap-8 md:gap-12"
    >
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Tabs.List className="flex gap-5 md:gap-8">
            {(
              [
                ["today", "Today’s plan"],
                ["roadmap", "Full roadmap"],
              ] as const
            ).map(([value, name]) => (
              <Tabs.Tab
                key={value}
                value={value}
                className="rounded-lg font-heading text-[1.625rem] leading-tight font-semibold whitespace-nowrap text-muted-foreground/60 decoration-ink decoration-[3px] underline-offset-[0.3em] transition-colors hover:text-foreground focus-visible:outline-3 focus-visible:outline-ring data-active:text-foreground data-active:underline md:text-h1"
              >
                {name}
              </Tabs.Tab>
            ))}
          </Tabs.List>
          {label}
        </div>
        {intro}
      </div>
      <Tabs.Panel value="today" className="data-ending-style:hidden flex flex-1 flex-col focus-visible:outline-none">
        {today}
      </Tabs.Panel>
      <Tabs.Panel value="roadmap" className="data-ending-style:hidden focus-visible:outline-none">
        {roadmap}
      </Tabs.Panel>
    </Tabs.Root>
  );
}
