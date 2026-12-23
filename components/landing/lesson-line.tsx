// The Welcome drawing, now on the landing page: one lesson, stopped for a doubt, then carried on.
const pen = { fill: "none", stroke: "var(--ink)", strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 5 } as const;

/** One lesson, drawn as a line: it stops for a doubt, then carries on from the same point. */
const hand = { fontFamily: "var(--font-hand)", fill: "var(--ink)", fontSize: 30 } as const;

export function LessonLine() {
  return (
    <figure className="max-w-[30rem]">
      <svg viewBox="0 0 600 270" role="img" aria-label="A lesson stops for a doubt, then carries on from the same place." className="w-full">
        <path d="M12 206C70 198 130 212 188 206S262 203 292 206" {...pen} />
        <path d="M292 206C222 160 206 62 296 50S382 158 300 203" {...pen} strokeDasharray="1 13" />
        <path d="M308 206C360 211 420 200 480 206S550 209 584 205" {...pen} />
        <path d="M566 190C574 196 580 201 586 205 579 210 572 215 565 222" {...pen} />
        <circle cx={299} cy={206} r={13} fill="var(--ink)" />
        {/* Styled on each text: the lesson diagrams on the same page carry a style for every <text>. */}
        <g>
          <text style={hand} x={12} y={252}>Lesson</text>
          <text style={hand} x={299} y={252} textAnchor="middle">Stop here</text>
          <text style={hand} x={588} y={252} textAnchor="end">Carry on</text>
          <text style={hand} x={299} y={112} textAnchor="middle">Doubt</text>
          <text style={hand} x={299} y={144} textAnchor="middle">cleared</text>
        </g>
      </svg>
    </figure>
  );
}
