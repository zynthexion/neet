import Link from "next/link";
import { navIcon } from "@/components/nav-icon";
import { heading, IconTile, SampleScreen, card } from "@/components/sample-screen";
import { NAV } from "@/lib/nav";
import { cn } from "@/lib/utils";

/** Every screen, grouped the same way as the menu. "Works" marks the parts that run for real. */
export default function MenuPage() {
  return (
    <SampleScreen title="Menu" sample={false}>
      <div className="enter flex flex-col gap-6">
        <h1 className={heading}>Every screen</h1>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {NAV.map((g) => (
            <section key={g.name} className={cn(card, "flex flex-col gap-3")}>
              <h2 className="font-heading text-h2 font-semibold">{g.name}</h2>
              <ul className="flex flex-col gap-2">
                {g.items.map((it) => (
                  <li key={it.href}>
                    <Link
                      href={it.href}
                      className="lift flex items-center gap-3 rounded-2xl border border-line bg-background p-2 pr-4 text-body leading-tight font-semibold focus-visible:outline-3 focus-visible:outline-ring"
                    >
                      <IconTile icon={navIcon(it.icon)} tone={it.tone} />
                      <span className="flex-1">{it.name}</span>
                      <span className={cn("text-small", it.live ? "text-bio-deep" : "text-muted-foreground")}>{it.live ? "Works" : "Sample data"}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </SampleScreen>
  );
}
