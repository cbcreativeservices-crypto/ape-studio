/**
 * The words of a wrong answer inside its red STOP WORK box. Pure, zero React:
 * the node tests import it.
 *
 * Owner answer W1 (2026-12-20): the box is already headed STOP WORK, so its
 * text no longer opens with "This choice is a safety-critical failure." (or
 * "Safety-critical failure."). The lesson data keeps the sentence: once the
 * right answer is in, the same reason also shows WITHOUT the box, and there
 * the sentence is the only thing that says how serious the choice was.
 */
const OPENING = /^(?:This choice is a s|S)afety-critical failure\. /;

export const whyInStopBox = (why: string): string => why.replace(OPENING, '');
