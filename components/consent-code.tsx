"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, GoTo } from "@/components/sample-screen";

/** "Send code" only shows what would happen: nothing is sent, nothing is saved. */
export function ConsentCode({ code }: { code: string }) {
  const [sent, setSent] = useState(false);
  return sent ? (
    <div className="flex flex-col gap-4">
      <p role="status" className="rounded-xl bg-ink-wash px-3.5 py-2.5 text-body font-semibold text-ink">
        Sample: nothing was sent. In the pilot, the parent gets this code by text.
      </p>
      <Field label="Code from the parent’s phone" value={code} />
      <GoTo href="/start/stage">Parent agreed: next</GoTo>
    </div>
  ) : (
    <Button data-sample-action onClick={() => setSent(true)} className="h-12 self-start rounded-xl bg-ink px-6 text-body font-semibold text-white hover:bg-ink/90">
      Send a code to the parent
    </Button>
  );
}
