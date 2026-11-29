/**
 * Grounding & Electrical Fundamentals Lab — the lesson list in step order
 * (array order = page order = nav order). Pure data; node-loadable (`.ts`
 * imports, like src/data/labKeyCatalog.ts) so tests read it without the app.
 */
import type { LessonDef } from '../labTypes.ts';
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

export const GROUNDING_LESSONS: readonly LessonDef[] = [
  LESSON_01,
  LESSON_02,
  LESSON_03,
  LESSON_04,
  LESSON_05,
  LESSON_06,
  LESSON_07,
  LESSON_08,
  LESSON_09,
  LESSON_10,
  LESSON_11,
  LESSON_12,
];

export { CAPSTONE, CAPSTONE_INTRO } from './capstone.ts';
