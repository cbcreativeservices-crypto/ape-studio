/**
 * Chapter registry — the fourteen chapters (spec Stage 1 §5) are added here
 * as they are built; the shell paces through whatever is listed.
 */
import type { ChapterDef } from '../labCtx';
import { Ch0Welcome } from './ch0Welcome';
import { Ch1Intervals } from './ch1Intervals';
import { Ch2Landmarks } from './ch2Landmarks';
import { Ch3Octave } from './ch3Octave';
import { Ch4Harmonics } from './ch4Harmonics';
import { Ch5Fifths } from './ch5Fifths';
import { Ch6Comma } from './ch6Comma';
import { Ch7Just } from './ch7Just';
import { Ch8Compare } from './ch8Compare';
import { Ch9Meantone } from './ch9Meantone';
import { Ch10Equal } from './ch10Equal';
import { Ch11Systems } from './ch11Systems';
import { Ch12Tradeoffs } from './ch12Tradeoffs';
import { Ch13Apply } from './ch13Apply';

export const CHAPTER_TITLES = [
  'Welcome and Listening Setup',
  'Intervals Are Frequency Relationships',
  'Ratio Landmarks',
  'Folding Notes Into One Octave',
  'Harmonic Alignment and Beating',
  'Build With Pure Fifths',
  'The Circle Does Not Close',
  'Build Harmony With Just Intonation',
  'Spot the Difference: Pythagorean Versus Just',
  'Build Quarter-Comma Meantone',
  'Divide the Octave Equally',
  'Compare Tuning Systems',
  'Tradeoffs, Musical Use, and Misconceptions',
  'Apply What You Learned',
] as const;

export const CHAPTER_COUNT = CHAPTER_TITLES.length;

// NEW COPY — one-line objectives, stated by the shell before each chapter.
export const CHAPTERS: ChapterDef[] = [
  { index: 0, title: CHAPTER_TITLES[0], short: 'Welcome', objective: 'Learn the one question every tuning system must answer.', rack: true, ackDone: true, Component: Ch0Welcome },
  { index: 1, title: CHAPTER_TITLES[1], short: 'Intervals', objective: 'Read an interval as a ratio and in cents — and see why a hertz difference is not an interval.', rack: true, Component: Ch1Intervals },
  { index: 2, title: CHAPTER_TITLES[2], short: 'Landmarks', objective: 'Know the five simple ratios by ear, by number and by position on the rail.', rack: true, Component: Ch2Landmarks },
  { index: 3, title: CHAPTER_TITLES[3], short: 'Fold', objective: 'Fold any ratio into the comparison octave with ×2 and ÷2, one step at a time.', rack: true, Component: Ch3Octave },
  { index: 4, title: CHAPTER_TITLES[4], short: 'Harmonics', objective: 'See why one tuning ratio makes upper harmonics coincide and another makes them beat.', rack: true, Component: Ch4Harmonics },
  { index: 5, title: CHAPTER_TITLES[5], short: 'Fifths', objective: 'Generate twelve notes from one rule — ×3/2, then fold — and watch where the last one lands.', rack: true, Component: Ch5Fifths },
  { index: 6, title: CHAPTER_TITLES[6], short: 'Comma', objective: 'Measure the Pythagorean comma exactly and see that it is not a rounding error.', rack: true, Component: Ch6Comma },
  { index: 7, title: CHAPTER_TITLES[7], short: 'Just', objective: 'Build pure triads from small ratios — and find what one fixed set of pitches gives up when the key changes.', rack: true, ackDone: true, Component: Ch7Just },
  { index: 8, title: CHAPTER_TITLES[8], short: 'Compare', objective: 'Find which degrees of two same-named scales differ, and by exactly what ratio.', rack: true, Component: Ch8Compare },
  { index: 9, title: CHAPTER_TITLES[9], short: 'Meantone', objective: 'Narrow the fifth until four of them, brought down two octaves, make a pure third. Then find the wolf, the fifth left badly out of tune.', rack: true, Component: Ch9Meantone },
  { index: 10, title: CHAPTER_TITLES[10], short: 'Equal', objective: 'Derive 2^(1/12) and see that equal semitones are equal ratios, not equal hertz.', rack: true, Component: Ch10Equal },
  { index: 11, title: CHAPTER_TITLES[11], short: 'Compare', objective: 'Compare four systems fairly: same C, same keys, same sounds — only the ratios change.', rack: true, ackDone: true, Component: Ch11Systems },
  { index: 12, title: CHAPTER_TITLES[12], short: 'Tradeoffs', objective: 'State what each system preserves, what it gives up, and which common claims are wrong.', Component: Ch12Tradeoffs },
  { index: 13, title: CHAPTER_TITLES[13], short: 'Apply', objective: 'Use six things you learned, this time without the walkthrough.', rack: true, Component: Ch13Apply },
];

/** Each chapter's own task, by the name the chapter shows (fix round
 *  2026-11-14, S2 §4). A chapter counts when ITS task is done (the code that
 *  calls ctx.markDone), never just for being opened. ONE source: WHAT'S LEFT
 *  says "Still to do: <task>", and since owner 2026-11-15 ("build waves 1
 *  thru 3", D62 TU-03) the chapter itself says "To finish: <task>" until it
 *  is done. */
export const CHAPTER_TASK: Readonly<Record<number, string>> = {
  0: 'press BEGIN LAB › (or NEXT) at the foot of the chapter.',
  1: 'answer the UNDERSTANDING CHECK correctly.',
  2: 'in the mini challenge, place a 3:2 ratio on the pitch rail.',
  3: 'fold 9/4, 27/8 and 3/4 into the octave, then press FINISH ›.',
  4: 'slide the third onto the pure 5/4, or answer the UNDERSTANDING CHECK correctly.',
  5: 'press ADD FIFTH until all twelve fifths are on the rail.',
  6: 'answer the UNDERSTANDING CHECK correctly.',
  7: 'answer the UNDERSTANDING CHECK, or press I’VE GOT IT › (or NEXT).',
  8: 'answer the UNDERSTANDING CHECK correctly.',
  9: 'narrow the fifth until four of them make a pure third.',
  10: 'press ADD ×r twelve times, up to the octave.',
  11: 'answer the UNDERSTANDING CHECK, or press I’VE COMPARED THEM › (or NEXT).',
  12: 'open at least three of the claims, then press UNDERSTOOD ›.',
  13: 'finish all six challenges.',
};

/** WHAT'S LEFT: each unfinished chapter's line (unchanged words). */
export const CHAPTER_FINISH: Readonly<Record<number, string>> = Object.fromEntries(
  Object.entries(CHAPTER_TASK).map(([k, t]) => [k, `Still to do: ${t}`]),
);

/** Inside the chapter, while its task is not done (D62 TU-03). */
export const chapterFinishLine = (index: number): string | undefined =>
  CHAPTER_TASK[index] ? `To finish: ${CHAPTER_TASK[index]}` : undefined;

/** The deeper chapter a beginner can come back to (owner 2026-11-15, D62
 *  TU-05). It still counts toward the lab like every chapter: what earns
 *  credit is unchanged, so it is marked "deeper", never "optional". */
export const DEEPER_CHAPTERS: ReadonlySet<number> = new Set([9]);
export const DEEPER_MARK = 'deeper chapter';
