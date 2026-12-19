import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function HomePage() {
  return (
    <main className="flex min-h-dvh flex-col items-start justify-center gap-8 px-6 md:px-16">
      <h1 className="font-heading text-5xl leading-none font-bold md:text-8xl">LearnWithAI</h1>
      <div className="flex flex-col gap-4 md:flex-row">
      <Link
        href="/lesson/cell"
        className={cn(buttonVariants(), "h-16 rounded-2xl px-8 text-xl md:text-2xl")}
      >
        Open the Cell lesson
      </Link>
      <Link
        href="/doubt"
        className={cn(
          buttonVariants({ variant: "secondary" }),
          "h-16 rounded-2xl px-8 text-xl md:text-2xl",
        )}
      >
        Ask a doubt
      </Link>
      </div>
    </main>
  );
}
