/**
 * Pro Audio Safety Lab — lessons in step order (array order = page order).
 * Pure data; node-loadable (`.ts` imports) so tests read it without the app.
 */
import type { SafetyLessonDef } from '../labTypes.ts';
import { SAFETY_LESSON_01 } from './lesson01.ts';
import { SAFETY_LESSON_02 } from './lesson02.ts';
import { SAFETY_LESSON_03 } from './lesson03.ts';
import { SAFETY_LESSON_04 } from './lesson04.ts';
import { SAFETY_LESSON_05 } from './lesson05.ts';
import { SAFETY_LESSON_06 } from './lesson06.ts';
import { SAFETY_LESSON_07 } from './lesson07.ts';
import { SAFETY_LESSON_08 } from './lesson08.ts';
import { SAFETY_LESSON_09 } from './lesson09.ts';
import { SAFETY_LESSON_10 } from './lesson10.ts';
import { SAFETY_LESSON_11 } from './lesson11.ts';
import { SAFETY_LESSON_12 } from './lesson12.ts';
import { SAFETY_LESSON_13 } from './lesson13.ts';
import { SAFETY_LESSON_14 } from './lesson14.ts';
import { SAFETY_LESSON_15 } from './lesson15.ts';

export const SAFETY_LESSONS: readonly SafetyLessonDef[] = [
  SAFETY_LESSON_01, SAFETY_LESSON_02, SAFETY_LESSON_03, SAFETY_LESSON_04, SAFETY_LESSON_05,
  SAFETY_LESSON_06, SAFETY_LESSON_07, SAFETY_LESSON_08, SAFETY_LESSON_09, SAFETY_LESSON_10,
  SAFETY_LESSON_11, SAFETY_LESSON_12, SAFETY_LESSON_13, SAFETY_LESSON_14, SAFETY_LESSON_15,
];

export { ENVIRONMENTS, INSPECT_VARIANTS } from './environments.ts';
export { ASSESSMENT, ASSESSMENT_INTRO, ASSESSMENT_DISCLAIMER } from './assessment.ts';
export { TEN_PRINCIPLES, PREPRODUCTION_CHECKLIST } from './reference.ts';
