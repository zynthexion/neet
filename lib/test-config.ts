// Settings for the chapter test. Estimates, for a teacher to tune.

/** The whole test gets one minute for each question. */
export const SECONDS_PER_QUESTION = 60;

/** NEET marking. */
export const MARKS = { correct: 4, wrong: -1, unattempted: 0 } as const;

/**
 * How long an answer took, in seconds. Under `fast` is too fast (likely a guess); up to `ideal`
 * is ideal; anything longer is overtime.
 */
export const TIME_BANDS = { fast: 15, ideal: 60 } as const;

/** Fewer questions than this on a topic is not enough to call it strong or weak. */
export const ENOUGH_QUESTIONS = 3;

/** A topic is strong at this share right or more, and weak below `WEAK`. */
export const STRONG = 0.75;
export const WEAK = 0.5;
