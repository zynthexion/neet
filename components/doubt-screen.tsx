"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { AppMenu } from "@/components/app-menu";
import { DoubtPanel } from "@/components/doubt-panel";
import { HOME } from "@/lib/routes";

/** The same doubt screen as Raise Hand, for a doubt outside a lesson. */
export function DoubtScreen({ rehearsed }: { rehearsed: string[] }) {
  const router = useRouter();
  return (
    <main className="mx-auto flex h-dvh max-w-[110rem] flex-col gap-3 overflow-hidden p-4 md:gap-4 md:px-8 md:py-5">
      <header className="flex min-h-9 items-center gap-3 text-body">
        <Link
          href={HOME}
          aria-label="Home"
          className="-m-2 rounded-lg p-2 focus-visible:outline-3 focus-visible:outline-ring"
        >
          <ArrowLeft className="size-5" />
        </Link>
        <h1 className="font-semibold">Ask a doubt</h1>
        <AppMenu compact className="ml-auto" />
      </header>
      <DoubtPanel
        open
        slideIndex={null}
        rehearsed={rehearsed}
        exitLabel="Back to Home"
        onExit={() => router.push(HOME)}
      />
    </main>
  );
}
