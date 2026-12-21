"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

const DISTRICTS = [
  "Thiruvananthapuram", "Kollam", "Pathanamthitta", "Alappuzha", "Kottayam", "Idukki", "Ernakulam",
  "Thrissur", "Palakkad", "Malappuram", "Kozhikode", "Wayanad", "Kannur", "Kasaragod",
];

const field = "h-12 rounded-xl border border-line bg-white px-4 text-body focus-visible:outline-3 focus-visible:outline-ring";
const label = "flex flex-col gap-1.5 text-small font-semibold md:text-body";

/** The sign-up form, as it will look. It sends and saves nothing. */
export function BetaForm() {
  const [joined, setJoined] = useState(false);
  return (
    <form
      data-testid="beta-form"
      onSubmit={(e) => {
        e.preventDefault(); // Nothing leaves the page.
        setJoined(true);
      }}
      className="flex flex-col gap-4 rounded-[20px] border border-line bg-card p-5 shadow-lift md:p-7"
    >
      <p className="self-start rounded-full border border-foreground/40 px-3 py-0.5 text-small font-semibold text-muted-foreground">
        Sample: nothing is sent or saved
      </p>
      <label className={label}>
        Your first name
        <input name="name" autoComplete="off" className={field} disabled={joined} />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={label}>
          Class
          <select name="class" className={field} defaultValue="Class 11" disabled={joined}>
            <option>Class 11</option>
            <option>Class 12</option>
          </select>
        </label>
        <label className={label}>
          District
          <select name="district" className={field} defaultValue="Ernakulam" disabled={joined}>
            {DISTRICTS.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
        </label>
      </div>
      <button
        type="submit"
        disabled={joined}
        className={cn(
          "lift h-12 rounded-xl px-6 text-body font-semibold text-white focus-visible:outline-3 focus-visible:outline-ring",
          joined ? "bg-bio-deep" : "bg-ink hover:bg-ink/90",
        )}
      >
        {joined ? (
          <span className="flex items-center justify-center gap-2">
            <Check aria-hidden className="size-5" />
            Thanks! (Sample: nothing was sent)
          </span>
        ) : (
          "Join the beta"
        )}
      </button>
    </form>
  );
}
