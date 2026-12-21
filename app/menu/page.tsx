import Link from "next/link";
import { heading, SampleScreen, card } from "@/components/sample-screen";
import { cn } from "@/lib/utils";
import { SampleLabel } from "@/components/sample-label";

type Item = [name: string, href: string];
const working: Item[] = [
  ["Cell lesson", "/lesson/cell"],
  ["Ask a doubt", "/doubt"],
  ["My progress", "/progress"],
];
// In the order a new student meets them.
const samples: Item[] = [
  ["Welcome", "/welcome"],
  ["Create account", "/signup"],
  ["Log in", "/login"],
  ["First test", "/diagnostic"],
  ["First test result", "/diagnostic/result"],
  ["Today’s plan", "/"],
  ["Full roadmap", "/?view=roadmap"],
  ["Subjects", "/subjects"],
  ["Practice and tests", "/practice"],
  ["Parent report", "/report"],
  ["Profile", "/profile"],
];

function Links({ items, className }: { items: Item[]; className?: string }) {
  return (
    <ul className={className}>
      {items.map(([name, href]) => (
        <li key={href} className="break-inside-avoid">
          <Link
            href={href}
            className="block rounded-md py-2 text-h2 leading-tight font-semibold decoration-ink decoration-2 underline-offset-6 hover:underline focus-visible:outline-3 focus-visible:outline-ring md:py-2.5"
          >
            {name}
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function MenuPage() {
  return (
    <SampleScreen title="Menu" sample={false}>
      <div className="grid flex-1 content-center gap-4 lg:grid-cols-[1fr_1.7fr] lg:gap-6">
        <section className={cn(card, "flex flex-col gap-4")}>
          <h1 className={cn(heading, "md:text-h1")}>Try it now</h1>
          <Links items={working} />
        </section>
        <section className={cn(card, "flex flex-col gap-4")}>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <h2 className={cn(heading, "md:text-h1")}>See the rest</h2>
            <SampleLabel />
          </div>
          <Links items={samples} className="md:columns-2 md:gap-10" />
        </section>
      </div>
    </SampleScreen>
  );
}
