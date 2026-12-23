import Link from "next/link";
import {
  BookOpen,
  CalendarDays,
  ChartColumn,
  ClipboardList,
  FileText,
  ListChecks,
  LogIn,
  Map as MapIcon,
  Megaphone,
  MessageCircleQuestion,
  PencilLine,
  Play,
  Sparkles,
  Timer,
  UserPlus,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { heading, IconTile, SampleScreen, card } from "@/components/sample-screen";
import type { Tone } from "@/lib/subject-tone";
import { cn } from "@/lib/utils";
import { SampleLabel } from "@/components/sample-label";

type Item = [name: string, href: string, icon: LucideIcon, tone: Tone];
const working: Item[] = [
  ["Cell lesson", "/lesson/cell", Play, "ink"],
  ["Ask a doubt", "/doubt", MessageCircleQuestion, "ink"],
  ["My progress", "/progress", ListChecks, "ink"],
  ["Chapter test", "/test", Timer, "ink"],
];
// In the order a new student meets them. The colours take turns, so neighbours differ.
const samples: Item[] = [
  ["Landing page", "/", Megaphone, "chem"],
  ["Welcome", "/welcome", Sparkles, "bio"],
  ["Create account", "/signup", UserPlus, "phy"],
  ["Log in", "/login", LogIn, "chem"],
  ["First test", "/diagnostic", ClipboardList, "bio"],
  ["First test result", "/diagnostic/result", ChartColumn, "phy"],
  ["Today’s plan", "/home", CalendarDays, "chem"],
  ["Full roadmap", "/home?view=roadmap", MapIcon, "bio"],
  ["Subjects", "/subjects", BookOpen, "phy"],
  ["Practice and tests", "/practice", PencilLine, "chem"],
  ["Parent report", "/report", FileText, "bio"],
  ["Profile", "/profile", UserRound, "phy"],
];

function Links({ items, className }: { items: Item[]; className?: string }) {
  return (
    <ul className={cn("grid gap-2.5", className)}>
      {items.map(([name, href, icon, tone]) => (
        <li key={href}>
          <Link
            href={href}
            className="lift flex items-center gap-3 rounded-2xl border border-line bg-background p-2.5 pr-4 text-body leading-tight font-semibold focus-visible:outline-3 focus-visible:outline-ring md:text-[1.1875rem]"
          >
            <IconTile icon={icon} tone={tone} />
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
      <div className="enter grid flex-1 content-center gap-4 lg:grid-cols-[1fr_1.7fr] lg:gap-6">
        <section className={cn(card, "flex flex-col gap-4")}>
          <h1 className={cn(heading, "md:text-h1")}>Try it now</h1>
          <Links items={working} />
        </section>
        <section className={cn(card, "flex flex-col gap-4")}>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <h2 className={cn(heading, "md:text-h1")}>See the rest</h2>
            <SampleLabel />
          </div>
          <Links items={samples} className="sm:grid-cols-2" />
        </section>
      </div>
    </SampleScreen>
  );
}
