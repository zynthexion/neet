"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { DoubtPanel } from "@/components/doubt-panel";

/** The same doubt screen as Raise Hand, for a doubt outside a lesson. */
export function DoubtScreen({ rehearsed }: { rehearsed: string[] }) {
  const router = useRouter();
  return (
    <main className="mx-auto flex h-dvh max-w-[110rem] flex-col gap-3 overflow-hidden p-4 md:gap-5 md:p-8">
      <header className="flex items-center gap-3 text-base md:text-2xl">
        <Link
          href="/"
          aria-label="Home"
          className="-m-2 rounded-lg p-2 focus-visible:outline-3 focus-visible:outline-ring"
        >
          <ArrowLeft className="size-6 md:size-8" />
        </Link>
        <h1 className="font-semibold">Ask a doubt</h1>
      </header>
      <DoubtPanel
        open
        slideIndex={null}
        rehearsed={rehearsed}
        exitLabel="Back to Home"
        onExit={() => router.push("/")}
      />
    </main>
  );
}
