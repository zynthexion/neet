// Formulas from our own lessons, drifting past in the subject colours. Decoration: hidden from screen readers.
const FORMULAS = [
  { text: "v = u + at", tone: "text-phy-deep" },
  { text: "70S = 50S + 30S", tone: "text-bio-deep" },
  { text: "PV = nRT", tone: "text-chem-deep" },
  { text: "s = ½(u + v)t", tone: "text-phy-deep" },
  { text: "80S = 60S + 40S", tone: "text-bio-deep" },
  { text: "H₂O", tone: "text-chem-deep" },
  { text: "F = ma", tone: "text-phy-deep" },
];

export function FormulaStrip() {
  return (
    <div aria-hidden data-testid="formula-strip" className="overflow-hidden border-y-2 border-dashed border-ink/25 py-3">
      <div className="marquee flex w-max gap-12 pr-12">
        {[...FORMULAS, ...FORMULAS].map((f, i) => (
          <span key={i} className={`font-hand text-[1.375rem] whitespace-nowrap md:text-[1.75rem] ${f.tone}`}>
            {f.text}
          </span>
        ))}
      </div>
    </div>
  );
}
