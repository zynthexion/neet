/** For a student who sounds distressed. Fixed words, never written by the model, and never spoken. */
export function Distress() {
  return (
    <>
      <p className="max-w-[46ch] text-[clamp(1.25rem,min(2.1vw,3.3vh),2.25rem)] leading-snug font-medium text-pretty">
        Ningal ippol valare budhimuttiyulla oru samayathiloode aanu kadannu pokunnathennu
        manassilakunnu. Ningal ottaykkalla. Ippol thanne ningalude mentor-odo vishwasamulla oru
        muthirnna aalodo samsarikkoo.
      </p>
      {/* First on a phone, so the numbers never need scrolling to. */}
      <ul className="grid max-w-5xl grid-cols-2 gap-3 max-md:order-first md:gap-5">
        <HelpLine number="14416" name="Tele-MANAS, free support" />
        <HelpLine number="112" name="Emergency" />
      </ul>
    </>
  );
}

function HelpLine({ number, name }: { number: string; name: string }) {
  return (
    <li>
      <a
        href={`tel:${number}`}
        className="flex h-full flex-col gap-1 rounded-2xl bg-card px-4 py-3 focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-ring md:px-8 md:py-6"
      >
        <span className="font-heading text-[clamp(2.5rem,min(6vw,11vh),6.5rem)] leading-none font-bold">
          {number}
        </span>
        <span className="text-base leading-tight md:text-2xl">{name}</span>
      </a>
    </li>
  );
}
