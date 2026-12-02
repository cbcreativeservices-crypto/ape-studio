/**
 * Pro Audio Safety Lab — page group A (owner build go 2026-12-01). Owned by ONE
 * builder; the lab screen merges every group by page number. Only built pages
 * are listed — never a placeholder.
 *
 * Group A: the card lessons 1, 3, 4, 5, 6 and 8 (pages/SafetyCardLessonPage.tsx,
 * on the Grounding lab's card pattern). Reading / decision pages, no Rack Unit
 * (none has a live display); each marks itself done (`manualDone`) once every
 * card and every quick check is answered correctly, with its screen guide
 * (safetyScreenGuidesA.ts).
 */
import type { GroupPage } from '../../grounding/pages/groupTypes';
import { SAFETY_LESSON_01 } from '../data/lesson01';
import { SAFETY_LESSON_03 } from '../data/lesson03';
import { SAFETY_LESSON_04 } from '../data/lesson04';
import { SAFETY_LESSON_05 } from '../data/lesson05';
import { SAFETY_LESSON_06 } from '../data/lesson06';
import { SAFETY_LESSON_08 } from '../data/lesson08';
import { SAFETY_SCREEN_GUIDES_A } from '../safetyScreenGuidesA';
import { SafetyLesson01Page, SafetyLesson03Page, SafetyLesson04Page, SafetyLesson05Page, SafetyLesson06Page, SafetyLesson08Page } from './SafetyCardLessonPage';

export const SAFETY_GROUP_A_PAGES: GroupPage[] = [
  { num: 1, page: { title: SAFETY_LESSON_01.title, short: 'L1', Component: SafetyLesson01Page, manualDone: true, guide: SAFETY_SCREEN_GUIDES_A.s01_culture_risk } },
  { num: 3, page: { title: SAFETY_LESSON_03.title, short: 'L3', Component: SafetyLesson03Page, manualDone: true, guide: SAFETY_SCREEN_GUIDES_A.s03_monitors_audience } },
  { num: 4, page: { title: SAFETY_LESSON_04.title, short: 'L4', Component: SafetyLesson04Page, manualDone: true, guide: SAFETY_SCREEN_GUIDES_A.s04_ppe_tools } },
  { num: 5, page: { title: SAFETY_LESSON_05.title, short: 'L5', Component: SafetyLesson05Page, manualDone: true, guide: SAFETY_SCREEN_GUIDES_A.s05_lifting } },
  { num: 6, page: { title: SAFETY_LESSON_06.title, short: 'L6', Component: SafetyLesson06Page, manualDone: true, guide: SAFETY_SCREEN_GUIDES_A.s06_slips_trips } },
  { num: 8, page: { title: SAFETY_LESSON_08.title, short: 'L8', Component: SafetyLesson08Page, manualDone: true, guide: SAFETY_SCREEN_GUIDES_A.s08_docks_transport } },
];
