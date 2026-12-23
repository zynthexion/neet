/** On anything that doesn't run yet. */
export function PilotLabel({ className = "" }: { className?: string }) {
  return (
    <p className={`shrink-0 self-start rounded-full border border-ink/50 bg-ink-wash px-3 py-0.5 text-small font-semibold whitespace-nowrap text-ink ${className}`}>
      Coming in pilot
    </p>
  );
}
