import { RotateCcw, Sparkles, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { VoiceStatus } from "@/components/use-voice";

type Props = {
  status: VoiceStatus;
  /** The answer was prepared in advance, not made just now. */
  saved?: boolean;
  onStop: () => void;
  onPlay: () => void;
};

/** Says who is talking, because it may not be the lesson's voice. */
export function HelperVoice({ status, saved, onStop, onPlay }: Props) {
  const button = "h-9 rounded-lg px-3 text-small font-semibold";
  return (
    <div className="flex min-h-9 flex-wrap items-center gap-x-3 gap-y-2 text-small">
      <h2 className="flex items-center gap-2 font-heading text-h2 font-semibold">
        <span aria-hidden className="grid size-8 place-items-center rounded-lg bg-ink-wash text-ink">
          <Sparkles className="size-4.5" />
        </span>
        Doubt helper
      </h2>
      {saved && (
        // On narrow screens the board comes first, and carries the label instead.
        <p className="hidden rounded-full border border-foreground/40 px-3 py-0.5 text-small font-semibold text-muted-foreground lg:block">
          Saved answer
        </p>
      )}
      {status === "speaking" || status === "preparing" ? (
        <Button variant="secondary" onClick={onStop} className={button}>
          <Square fill="currentColor" />
          Stop
        </Button>
      ) : (
        <Button variant="secondary" onClick={onPlay} className={button}>
          <RotateCcw />
          {status === "failed" ? "Try the voice again" : "Play again"}
        </Button>
      )}
      {status === "failed" && <p>The voice didn&rsquo;t load.</p>}
    </div>
  );
}
