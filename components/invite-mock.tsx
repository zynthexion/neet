"use client";

import { useEffect, useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { Copy, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SampleLabel } from "@/components/sample-label";

// `.example` is a reserved domain: this link can never lead anywhere.
const SAMPLE_LINK = "learnwithai.example/join/CELL-7K2Q";

const pill =
  "shrink-0 rounded-full border border-foreground/40 px-3 py-0.5 text-small font-semibold whitespace-nowrap text-muted-foreground";

/**
 * A preview of learning together, for the presenter link only. It is not built: nothing is
 * sent, saved or copied, and it says so.
 */
export function InviteMock({ onOpen, onJoin }: { onOpen: () => void; onJoin: () => void }) {
  const [open, setOpen] = useState(false);
  const [joined, setJoined] = useState(false);
  // Scripted: Anu "opens the link" a moment after the dialog does.
  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => setJoined(true), 2000);
    return () => clearTimeout(timer);
  }, [open]);
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setJoined(false);
        if (next) onOpen();
      }}
    >
      <Dialog.Trigger
        aria-label="Invite classmate"
        className="flex h-9 shrink-0 items-center gap-2 rounded-full border border-line bg-card px-3 text-small font-semibold transition-colors hover:border-foreground/30 focus-visible:outline-3 focus-visible:outline-ring"
      >
        <UserPlus aria-hidden className="size-4" />
        <span className="max-md:hidden">Invite classmate</span>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-foreground/30" />
        <Dialog.Popup className="fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[min(32rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 flex-col gap-5 overflow-y-auto rounded-[20px] border border-line bg-card p-6 shadow-lift focus-visible:outline-none md:p-7">
          <div className="flex flex-wrap items-center gap-2">
            <Dialog.Title className="mr-auto font-heading text-h2 font-semibold">Learn together</Dialog.Title>
            <p className={pill}>Coming in pilot</p>
            <SampleLabel />
          </div>
          <Dialog.Description className="text-body text-muted-foreground">
            Send this link to a classmate to watch this lesson with you.
          </Dialog.Description>

          <div className="flex flex-col gap-2">
            <div className="flex flex-col gap-2 sm:flex-row">
              {/* Text, not a field: there is nothing to select or copy. */}
              <p
                data-testid="invite-link"
                className="flex min-h-12 min-w-0 flex-1 items-center rounded-xl border border-line bg-background px-4 py-2 text-body break-all text-muted-foreground"
              >
                {SAMPLE_LINK}
              </p>
              <Button disabled className="h-12 rounded-xl px-4 text-body font-semibold">
                <Copy aria-hidden />
                Copy link
              </Button>
            </div>
            <p className="text-small text-muted-foreground">Sample only, nothing is sent.</p>
          </div>

          <div data-testid="joined" className="flex items-center gap-4 rounded-xl border border-line p-4">
            <span
              aria-hidden
              className="flex size-11 shrink-0 items-center justify-center rounded-full bg-(--ink-wash) font-heading text-h2 font-semibold text-ink"
            >
              A
            </span>
            <div className="min-w-0">
              <p role="status" className="text-body font-semibold">
                {joined ? "Anu joined" : "Anu is opening the link\u2026"}
              </p>
              <p className="text-small text-muted-foreground">
                {joined ? "Ready to watch the same lesson with you" : "Scripted for this preview"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-3">
            <Dialog.Close render={<Button variant="outline" className="h-12 rounded-xl px-6 text-body font-semibold" />}>
              Close
            </Dialog.Close>
            <Button
              disabled={!joined}
              onClick={() => {
                setOpen(false);
                onJoin();
              }}
              className="h-12 rounded-xl bg-ink px-6 text-body font-semibold text-white hover:bg-ink/90"
            >
              Study together
            </Button>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
