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
        history.replaceState(null, "", next === "roadmap" ? "/?view=roadmap" : "/");
      }}
      className="flex flex-1 flex-col gap-6 md:gap-[5vh]"
    >
      <div className="flex flex-col gap-2 md:gap-3">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <Tabs.List className="flex gap-4 md:gap-10">
            {(
              [
                ["today", "Today’s plan"],
                ["roadmap", "Full roadmap"],
              ] as const
            ).map(([value, name]) => (
              <Tabs.Tab
                key={value}
                value={value}
                className="rounded-lg font-heading text-[clamp(1.5rem,min(4.2vw,8vh),4.5rem)] leading-tight font-bold whitespace-nowrap text-muted-foreground/70 decoration-ink decoration-4 underline-offset-[0.2em] hover:text-foreground focus-visible:outline-3 focus-visible:outline-ring data-active:text-foreground data-active:underline md:decoration-[6px]"
              >
                {name}
              </Tabs.Tab>
            ))}
          </Tabs.List>
          {label}
        </div>
        {intro}
      </div>
      <Tabs.Panel value="today" className="flex flex-1 flex-col justify-center focus-visible:outline-none">
        {today}
      </Tabs.Panel>
      <Tabs.Panel value="roadmap" className="focus-visible:outline-none">
        {roadmap}
      </Tabs.Panel>
    </Tabs.Root>
  );
}
