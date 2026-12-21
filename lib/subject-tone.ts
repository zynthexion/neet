/** Each subject's own colour, for the screens outside the lesson. */
export type Tone = "bio" | "phy" | "chem" | "ink";

export function tone(subject: string): Tone {
  const s = subject.toLowerCase();
  if (s.startsWith("bio")) return "bio";
  if (s.startsWith("phy")) return "phy";
  if (s.startsWith("chem")) return "chem";
  return "ink";
}

/** Written out in full so Tailwind sees every class. `button` is dark enough for white text. */
export const TONE = {
  bio: { color: "var(--bio)", fill: "bg-bio", wash: "bg-bio-wash", text: "text-bio-deep", border: "border-bio/25", button: "bg-bio-deep" },
  phy: { color: "var(--phy)", fill: "bg-phy", wash: "bg-phy-wash", text: "text-phy-deep", border: "border-phy/25", button: "bg-phy-deep" },
  chem: { color: "var(--chem)", fill: "bg-chem", wash: "bg-chem-wash", text: "text-chem-deep", border: "border-chem/25", button: "bg-chem-deep" },
  ink: { color: "var(--ink)", fill: "bg-ink", wash: "bg-ink-wash", text: "text-ink", border: "border-ink/20", button: "bg-ink" },
} as const;
