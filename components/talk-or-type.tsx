"use client";

import type { Ref } from "react";
import { Mic } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { MicStatus } from "@/components/use-push-to-talk";
import { MAX_DOUBT_LENGTH } from "@/lib/doubt";
import { cn } from "@/lib/utils";

export const MIC_MESSAGES: Partial<Record<MicStatus, string>> = {
  ready: "Microphone ready. Hold the button while you speak.",
  "too-short": "Keep holding the button while you speak.",
  blocked: "The microphone is blocked. Allow it in the browser, or type instead.",
  "no-mic": "No microphone found. Type instead.",
};

type TalkButtonProps = {
  className?: string;
  status: MicStatus;
  level: number;
  onHold: () => void;
  onRelease: () => void;
};

export function TalkButton({ className, status, level, onHold, onRelease }: TalkButtonProps) {
  const listening = status === "listening";
  const label = listening ? "Listening…" : status === "starting" ? "Starting…" : "Hold to speak";
  return (
    <button
      type="button"
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        // Keeps the hold going if the finger slides off the button.
        e.currentTarget.setPointerCapture(e.pointerId);
        onHold();
      }}
      onPointerUp={onRelease}
      onPointerCancel={onRelease}
      onKeyDown={(e) => {
        if (e.key !== " " && e.key !== "Enter") return;
        e.preventDefault();
        if (!e.repeat) onHold();
      }}
      onKeyUp={(e) => {
        if (e.key === " " || e.key === "Enter") onRelease();
      }}
      onBlur={onRelease}
      // A long press on a phone would otherwise open a menu.
      onContextMenu={(e) => e.preventDefault()}
      className={cn("relative flex h-16 shrink-0 touch-none items-center justify-center gap-3 rounded-2xl bg-hand px-6 text-xl font-bold text-foreground select-none focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-ring md:h-20 md:px-8 md:text-3xl", className)}
    >
      <span className="relative flex size-9 items-center justify-center md:size-12">
        {/* Grows with the real sound level, so you can see the microphone working. */}
        {listening && (
          <span
            data-testid="mic-level"
            className="absolute inset-0 rounded-full bg-foreground/25"
            style={{ transform: `scale(${0.8 + level * 0.8})` }}
          />
        )}
        <Mic strokeWidth={2.5} className="relative size-7 md:size-9" />
      </span>
      {/* The longest label sets the width, so the button does not jump. */}
      <span className="grid text-left">
        <span aria-hidden className="invisible col-start-1 row-start-1">
          Hold to speak
        </span>
        <span className="col-start-1 row-start-1">{label}</span>
      </span>
    </button>
  );
}

type TextBoxProps = {
  ref?: Ref<HTMLTextAreaElement>;
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  busy: boolean;
  label: string;
  placeholder: string;
  action?: string;
  className?: string;
};

export function TextBox({ ref, value, onChange, onSubmit, busy, label, placeholder, action = "Ask", className }: TextBoxProps) {
  return (
    <form
      className={cn(
        "flex flex-1 gap-2 rounded-2xl bg-card p-2 focus-within:outline-3 focus-within:-outline-offset-3 focus-within:outline-ring",
        className,
      )}
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <textarea
        ref={ref}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          // isComposing: Enter can also confirm a word on a Malayalam keyboard.
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            onSubmit();
          }
        }}
        rows={1}
        maxLength={MAX_DOUBT_LENGTH}
        aria-label={label}
        placeholder={placeholder}
        className="field-sizing-content max-h-28 min-h-12 min-w-0 flex-1 resize-none bg-transparent px-3 py-2.5 text-xl leading-snug outline-none placeholder:text-muted-foreground md:min-h-16 md:px-5 md:py-4 md:text-2xl"
      />
      <Button
        type="submit"
        variant="secondary"
        disabled={!value.trim() || busy}
        className="h-12 self-end rounded-xl px-5 text-lg font-semibold md:h-16 md:px-8 md:text-2xl"
      >
        {action}
      </Button>
    </form>
  );
}
