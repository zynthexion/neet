// How a feature goes, as small paper tags joined by pen arrows. They pop in, in turn, with their section.
const pen = { fill: "none", stroke: "var(--ink)", strokeWidth: 2.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;

export function Steps({ items }: { items: string[] }) {
  return (
    <ol data-testid="steps" className="flex flex-wrap items-center gap-x-1.5 gap-y-2.5 pt-1">
      {items.map((item, i) => (
        <li key={item} className="flex items-center gap-1.5" style={{ ["--c" as string]: i }}>
          {i > 0 && (
            <svg aria-hidden viewBox="0 0 28 16" className="h-3.5 w-6 shrink-0">
              <path d="M2 9C9 6 16 11 24 8" {...pen} />
              <path d="M19 4L25 8 20 13" {...pen} />
            </svg>
          )}
          <span className="chip rounded-lg border-2 border-foreground/70 px-2.5 py-1 text-small font-semibold md:text-body">{item}</span>
        </li>
      ))}
    </ol>
  );
}
