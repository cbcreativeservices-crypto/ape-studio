/**
 * Electronics Workbench lab — what is BUILT. The lab screen lists a lesson or
 * a case only when its bench (a simulator lesson), its drawing (a cards
 * lesson) or its case bench is registered here: no placeholder rows, no
 * promise of pages to come (owner rule: no future promises).
 *
 * One line per lesson; the lab's lead owns this file (the bench builders
 * report, the lead adds the line).
 */
import type { ReactNode } from 'react';
import type { ScreenGuide } from '../../../../features/lab/screenGuide/types';
import type { Walk } from '../../../../features/lab/walkthrough/types';
import type { CaseBench, LessonBench } from '../bench/benchTypes';
import { LESSON_01_FIGURES } from '../art/benchScene';
import { LESSON_18_FIGURES } from '../art/solder';
import { CASE_BENCH_20 } from '../benches/case20';
import { CASE_BENCH_A } from '../benches/caseA';
import { CASE_BENCH_B } from '../benches/caseB';
import { CASE_BENCH_C } from '../benches/caseC';
import { BENCH_11 } from '../benches/lesson11';
import { BENCH_12 } from '../benches/lesson12';
import { BENCH_08 } from '../benches/lesson08';
import { BENCH_09 } from '../benches/lesson09';
import { BENCH_10 } from '../benches/lesson10';
import { BENCH_16 } from '../benches/lesson16';
import { BENCH_17 } from '../benches/lesson17';
import { BENCH_13 } from '../benches/lesson13';
import { BENCH_14 } from '../benches/lesson14';
import { BENCH_15 } from '../benches/lesson15';
import { BENCH_02 } from '../benches/lesson02';
import { BENCH_03 } from '../benches/lesson03';
import { BENCH_04 } from '../benches/lesson04';
import { BENCH_05 } from '../benches/lesson05';
import { BENCH_06 } from '../benches/lesson06';
import { BENCH_07 } from '../benches/lesson07';
import { BENCH_19 } from '../benches/lesson19';
import { ELECTRONICS_SCREEN_GUIDES, ELECTRONICS_WALKS } from './electronicsGuides';

/** Simulator lessons: lesson number → its bench. */
export const LESSON_BENCHES: Readonly<Partial<Record<number, LessonBench>>> = {
  2: BENCH_02,
  3: BENCH_03,
  4: BENCH_04,
  5: BENCH_05,
  6: BENCH_06,
  7: BENCH_07,
  8: BENCH_08,
  9: BENCH_09,
  10: BENCH_10,
  11: BENCH_11,
  12: BENCH_12,
  13: BENCH_13,
  14: BENCH_14,
  15: BENCH_15,
  16: BENCH_16,
  17: BENCH_17,
  19: BENCH_19,
};

/** A cards lesson's drawings: the lesson's drawing with its KEY (it registers `ew.NN.drawing` and `ew.NN.key`), and
 *  where the lesson has them, one drawing per card. */
export type CardFigures = { figure: () => ReactNode; cardFigure?: (cardId: string) => ReactNode };

/** Cards lessons (1 and 18): lesson number → its drawings. */
export const CARD_FIGURES: Readonly<Partial<Record<number, CardFigures>>> = {
  1: LESSON_01_FIGURES,
  18: LESSON_18_FIGURES,
};

/** The service-bench cases, in order. */
export const CASE_BENCHES: readonly CaseBench[] = [
  CASE_BENCH_20,
  CASE_BENCH_A,
  CASE_BENCH_B,
  CASE_BENCH_C,
];

/** Guided walks: lesson number → its finished guide (pages/electronicsGuides.ts). ⏸ Shown only by the dev guide preview until Phase 6 [MD:D89]. */
export const LESSON_WALKS: Readonly<Partial<Record<number, Walk>>> = ELECTRONICS_WALKS;

/** "Explain this screen" guides (the header ⓘ): lesson number → its guide. */
export const LESSON_SCREEN_GUIDES: Readonly<Partial<Record<number, ScreenGuide>>> = ELECTRONICS_SCREEN_GUIDES;
