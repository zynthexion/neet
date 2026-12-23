// The study planner on the first-test result. Simple arithmetic, run in the browser, saved nowhere.
// The numbers below are our own rough planning rules, not facts about the exam: check them with a
// teacher before the pilot.

export const TARGETS = [450, 550, 650] as const; // out of 720; 650 means "650 or more"
export const HOURS = [1, 2, 3, 4] as const; // 4 means "4 or more"
export const MONTHS = [6, 12, 24] as const;

export type Target = (typeof TARGETS)[number];
export type Choice = { target: Target; hours: (typeof HOURS)[number]; months: (typeof MONTHS)[number] };

/** Estimate: Physics, Chemistry and Biology, Class 11 and 12. Check against the current syllabus. */
export const SYLLABUS_CHAPTERS = 90;

const REVISION_WEEKS: Record<Target, number> = { 450: 4, 550: 6, 650: 8 };
const PRACTICE_SHARE: Record<Target, number> = { 450: 0.3, 550: 0.35, 650: 0.4 };
// Hours to learn and practise one chapter well enough for the aim.
const HOURS_PER_CHAPTER: Record<Target, number> = { 450: 6, 550: 8, 650: 10 };
const REVISE_SHARE = 0.2;
const STUDY_DAYS = 6; // one day off a week
const WEEKS_PER_MONTH = 52 / 12;

export function makePlan({ target, hours, months }: Choice) {
  const weeks = Math.round(months * WEEKS_PER_MONTH);
  const revisionWeeks = REVISION_WEEKS[target];
  const studyWeeks = weeks - revisionWeeks;
  const perWeek = SYLLABUS_CHAPTERS / studyWeeks;

  const minutes = hours * 60;
  const revise = Math.round((minutes * REVISE_SHARE) / 5) * 5;
  const practice = Math.round((minutes * PRACTICE_SHARE[target]) / 5) * 5;
  const lesson = minutes - revise - practice;

  const needed = perWeek * HOURS_PER_CHAPTER[target];
  const available = hours * STUDY_DAYS * (1 - REVISE_SHARE);
  return {
    weeks,
    studyWeeks,
    revisionWeeks,
    /** Chapters to finish each week, to one decimal. */
    perWeek: Math.round(perWeek * 10) / 10,
    day: { lesson, practice, revise },
    tight: needed > available,
  };
}
