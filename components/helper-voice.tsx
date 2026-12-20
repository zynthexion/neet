import { RotateCcw, Square } from "lucide-react";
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
  const button = "h-12 rounded-xl px-5 text-lg font-semibold md:text-xl";
  return (
    <div className="flex min-h-12 flex-wrap items-center gap-x-4 gap-y-2 text-base md:text-xl">
      <h2 className="font-heading text-xl font-bold md:text-3xl">Doubt helper</h2>
      {saved && (
        // On narrow screens the board comes first, and carries the label instead.
        <p className="hidden rounded-full border-2 border-foreground px-4 py-0.5 text-lg font-semibold md:text-2xl lg:block">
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
