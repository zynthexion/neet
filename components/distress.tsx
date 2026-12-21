/** For a student who sounds distressed. Fixed words, never written by the model, and never spoken. */
export function Distress() {
  return (
    <>
      {/* Sizes are capped by the screen's height too, so both numbers always fit, also with Large text. */}
      <p className="max-w-[46ch] text-body leading-snug font-medium text-pretty md:text-[min(var(--text-h2),3vh)]">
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
        className="flex h-full flex-col gap-1 rounded-[20px] border border-line bg-card px-4 py-3 focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-ring md:px-8 md:py-[min(1.5rem,2.6vh)]"
      >
        <span className="font-heading text-[2.5rem] leading-none font-bold md:text-[min(4rem,8vh)]">
          {number}
        </span>
        <span className="text-body leading-tight md:text-[min(var(--text-h2),3vh)]">{name}</span>
      </a>
    </li>
  );
}
