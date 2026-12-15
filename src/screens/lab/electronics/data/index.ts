/**
 * Electronics Workbench lab — every lesson and case, in order (pure data).
 * One place the lab screen, the guides and the content test read from.
 */
import type { CaseDef, ElectronicsLessonDef } from '../labTypes.ts';
import { LESSON_01 } from './lesson01.ts';
import { LESSON_02 } from './lesson02.ts';
import { LESSON_03 } from './lesson03.ts';
import { LESSON_04 } from './lesson04.ts';
import { LESSON_05 } from './lesson05.ts';
import { LESSON_06 } from './lesson06.ts';
import { LESSON_07 } from './lesson07.ts';
import { LESSON_08 } from './lesson08.ts';
import { LESSON_09 } from './lesson09.ts';
import { LESSON_10 } from './lesson10.ts';
import { LESSON_11 } from './lesson11.ts';
import { LESSON_12 } from './lesson12.ts';
import { LESSON_13 } from './lesson13.ts';
import { LESSON_14 } from './lesson14.ts';
import { LESSON_15 } from './lesson15.ts';
import { LESSON_16 } from './lesson16.ts';
import { LESSON_17 } from './lesson17.ts';
import { LESSON_18 } from './lesson18.ts';
import { LESSON_19 } from './lesson19.ts';
import { LESSON_20 } from './lesson20.ts';
import { CASE_20 } from './case20.ts';
import { CASE_A } from './caseA.ts';
import { CASE_B } from './caseB.ts';
import { CASE_C } from './caseC.ts';

/** Lessons 1 to 20, in order. */
export const ELECTRONICS_LESSONS: readonly ElectronicsLessonDef[] = [
  LESSON_01, LESSON_02, LESSON_03, LESSON_04, LESSON_05, LESSON_06, LESSON_07, LESSON_08, LESSON_09, LESSON_10,
  LESSON_11, LESSON_12, LESSON_13, LESSON_14, LESSON_15, LESSON_16, LESSON_17, LESSON_18, LESSON_19, LESSON_20,
];

/** The three final cases, in order (Lesson 20's own jobs are CASE_20). */
export const ELECTRONICS_FINAL_CASES: readonly CaseDef[] = [CASE_A, CASE_B, CASE_C];

/** Every case bench: Lesson 20's jobs, then the three final cases. */
export const ELECTRONICS_CASES: readonly CaseDef[] = [CASE_20, CASE_A, CASE_B, CASE_C];

export { CASE_20, CASE_A, CASE_B, CASE_C };
