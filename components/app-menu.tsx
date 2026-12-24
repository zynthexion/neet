"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { navIcon } from "@/components/nav-icon";
import { NAV } from "@/lib/nav";
import { TONE } from "@/lib/subject-tone";
import { cn } from "@/lib/utils";

const top = [
  { name: "Today", href: "/home" },
  { name: "Roadmap", href: "/roadmap" },
  { name: "Tests", href: "/test" },
  { name: "Parent report", href: "/report" },
];

/**
 * The same menu on every screen: a few links on a laptop, and every screen behind "Menu".
 * `compact` shows the Menu button only (the lesson and doubt screens); `onOpen` runs as it opens.
 */
export function AppMenu({ compact = false, onOpen, className }: { compact?: boolean; onOpen?: () => void; className?: string }) {
  const [open, setOpen] = useState(false);
  const here = usePathname();
  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", close);
    return () => removeEventListener("keydown", close);
  }, [open]);

  return (
    <>
      <nav aria-label="Main" className={cn("flex shrink-0 items-center gap-1", className)}>
        {!compact && top.map((t) => (
          <Link
            key={t.href}
            href={t.href}
            aria-current={here === t.href ? "page" : undefined}
            className="rounded-lg px-2.5 py-1.5 text-body font-semibold text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-3 focus-visible:outline-ring aria-[current=page]:text-ink max-lg:hidden"
          >
            {t.name}
          </Link>
        ))}
        <button
          type="button"
          aria-expanded={open}
          aria-controls="app-menu"
          onClick={() => {
            onOpen?.();
            setOpen(true);
          }}
          className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-body font-semibold hover:bg-secondary focus-visible:outline-3 focus-visible:outline-ring"
        >
          <Menu aria-hidden className="size-5" /> Menu
        </button>
      </nav>
      {/* In <body>, not in the page: an animated page (its transform) would otherwise trap a fixed drawer. */}
      {open &&
        createPortal(
        <div className="fixed inset-0 z-50 flex justify-end">
          <button type="button" aria-label="Close the menu" onClick={() => setOpen(false)} className="absolute inset-0 bg-foreground/35" />
          <div
            id="app-menu"
            role="dialog"
            aria-modal
            aria-label="Menu"
            className="drawer-in relative flex h-full w-full max-w-sm flex-col gap-5 overflow-y-auto bg-background p-5 shadow-lift md:p-6"
          >
            <div className="flex items-center justify-between">
              <p className="font-heading text-h1 font-semibold">Menu</p>
              <button type="button" autoFocus onClick={() => setOpen(false)} aria-label="Close" className="-m-2 rounded-lg p-2 focus-visible:outline-3 focus-visible:outline-ring">
                <X className="size-6" />
              </button>
            </div>
            {NAV.map((g) => (
              <section key={g.name} className="flex flex-col gap-1.5">
                <h2 className="text-small font-semibold text-muted-foreground">{g.name}</h2>
                <ul className="flex flex-col gap-1">
                  {g.items.map((it) => {
                    const Icon = navIcon(it.icon);
                    return (
                      <li key={it.href}>
                        <Link
                          href={it.href}
                          onClick={() => setOpen(false)}
                          aria-current={here === it.href ? "page" : undefined}
                          className="flex items-center gap-3 rounded-xl p-1.5 pr-3 text-body font-semibold hover:bg-secondary focus-visible:outline-3 focus-visible:outline-ring aria-[current=page]:bg-ink-wash"
                        >
                          <span aria-hidden className={cn("grid size-9 place-items-center rounded-lg", TONE[it.tone].wash, TONE[it.tone].text)}>
                            <Icon className="size-[1.1rem]" />
                          </span>
                          <span className="flex-1">{it.name}</span>
                          {it.live && <span className="text-small font-semibold text-bio-deep">Works</span>}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        </div>,
          document.body,
        )}
    </>
  );
}
