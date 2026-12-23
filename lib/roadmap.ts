// A student's roadmap: the order of chapters, from their stage, their tags and their first test. Pure.
import syllabus from "../content/syllabus.json" with { type: "json" };

export type Chapter = (typeof syllabus.chapters)[number];
export type Step = { title: string; subject: string; reasons: string[] };
export type Roadmap = { steps: Step[]; why: string[]; extras: { title: string; detail: string }[] };

const SUBJECTS = ["Biology", "Physics", "Chemistry"];
const byOrder = (a: Chapter, b: Chapter) => a.order - b.order || SUBJECTS.indexOf(a.subject) - SUBJECTS.indexOf(b.subject);
const c11 = syllabus.chapters.filter((c) => c.class === 11).sort(byOrder);
const c12 = syllabus.chapters.filter((c) => c.class === 12).sort(byOrder);
const high = (c: Chapter) => c.weight === "high";
const step = (c: Chapter, ...reasons: string[]): Step => ({ title: c.title, subject: c.subject, reasons });

/** Where school is for a mid-year joiner, in each subject's chapter order. */
const SCHOOL_AT = 4;

export function buildRoadmap(stage: string, tags: string[], weak: string[]): Roadmap {
  let steps: Step[];
  const why: string[] = [];
  switch (stage) {
    case "class11-mid":
      steps = [
        ...c11.filter((c) => c.order >= SCHOOL_AT).map((c) => step(c, "At school now")),
        ...c11.filter((c) => c.order < SCHOOL_AT).map((c) => step(c, "Weekend catch-up")),
      ];
      why.push("Your school's current chapters come first, so lessons match class.", "The chapters you missed fit into weekends.");
      break;
    case "class11-late":
      steps = [...c11.filter(high).map((c) => step(c, "High weightage")), ...c11.filter((c) => !high(c)).map((c) => step(c))];
      why.push("With exams near, the chapters that carry the most questions come first.", "Then the rest, and a mixed revision week to finish.");
      break;
    case "class12": {
      const revise = c11.filter(high);
      steps = c12.flatMap((c, i) => [step(c, "Class 12"), ...(revise[i] ? [step(revise[i], "Class 11 revision")] : [])]);
      steps.push(...revise.slice(c12.length).map((c) => step(c, "Class 11 revision")));
      why.push("Class 12 chapters in school order, for the board exam and NEET together.", "Each one is paired with a high-weightage Class 11 chapter to revise.");
      break;
    }
    case "repeater": {
      const all = [...c11, ...c12];
      steps = [...all.filter(high).map((c) => step(c, "High weightage")), ...all.filter((c) => !high(c)).map((c) => step(c))];
      why.push("Your weak chapters first, then chapters ranked by weightage.", "A mock test every week once the plan starts.");
      break;
    }
    default:
      steps = c11.map((c) => step(c));
      why.push("Class 11 chapters in the order school teaches them, a little each day.");
  }

  // Chapters the first test found weak go to the front.
  const front = weak.map((title) => {
    const found = steps.find((s) => s.title === title);
    const c = syllabus.chapters.find((c) => c.title === title);
    return found ? { ...found, reasons: ["From your first test", ...found.reasons] } : c ? step(c, "From your first test") : null;
  });
  const first = front.filter((s): s is Step => s !== null);
  if (first.length) why.unshift(`Your first test found ${first.length === 1 ? "one chapter" : `${first.length} chapters`} to start with.`);
  steps = [...first, ...steps.filter((s) => !weak.includes(s.title))];

  const extras: Roadmap["extras"] = [];
  if (tags.includes("board-switcher"))
    extras.push({ title: "Syllabus check", detail: "Your school chapters are matched to NCERT, and any topic you haven't met is added." });
  if (tags.includes("returning"))
    extras.push({ title: "A gentle restart", detail: "A short, easy revision week first, and a mentor checks in after it." });
  return { steps, why, extras };
}
