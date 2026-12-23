"use client";

import { useEffect, useRef } from "react";

/** A pencil line across the top of the page that grows as you read down it. Decoration only. */
export function ScrollPencil() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let frame = 0;
    const draw = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - innerHeight;
      ref.current?.style.setProperty("--read", String(max > 0 ? Math.min(1, scrollY / max) : 1));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };
    draw();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    return () => {
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);
  return (
    <div ref={ref} aria-hidden data-testid="scroll-pencil" className="scroll-pencil pointer-events-none fixed inset-x-0 top-0 z-50 h-1">
      <div className="scroll-pencil-line h-full bg-ink" />
    </div>
  );
}
