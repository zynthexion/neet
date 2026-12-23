import Link from "next/link";
import { AppMenu } from "@/components/app-menu";
import { TextSize } from "@/components/text-size";

/** The top of a main screen: the name, then the same menu as everywhere else. */
export function AppHeader({ children }: { children?: React.ReactNode }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <Link href="/home" className="flex items-center gap-2 rounded-lg font-heading text-h2 leading-none font-bold focus-visible:outline-3 focus-visible:outline-ring">
        <span aria-hidden className="flex gap-1">
          <span className="size-2.5 rounded-full bg-bio" />
          <span className="size-2.5 rounded-full bg-phy" />
          <span className="size-2.5 rounded-full bg-chem" />
        </span>
        LearnWithAI
      </Link>
      <div className="flex items-center gap-2 md:gap-3">
        {children}
        <TextSize className="max-md:hidden" />
        <AppMenu />
      </div>
    </header>
  );
}
