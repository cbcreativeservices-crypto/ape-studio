/**
 * Pro Audio Safety Lab — page group B (owner build go 2026-12-01). Owned by ONE
 * builder; the lab screen merges every group by page number. Only built pages
 * are listed — never a placeholder.
 *
 * Group B: the card lessons 9 to 14 (BLessonPages.tsx) and the reference pages
 * 16 and 17 (BReferencePages.tsx). Each lesson is a reading / decision page (no
 * Rack Unit: no live display) that marks itself done (`manualDone`) once every card and every
 * quick check is right. The reference pages are reading pages: no credit,
 * nothing scored, never blocking.
 */
import type { GroupPage } from '../../grounding/pages/groupTypes';
import { SAFETY_LESSON_09 } from '../data/lesson09';
import { SAFETY_LESSON_10 } from '../data/lesson10';
import { SAFETY_LESSON_11 } from '../data/lesson11';
import { SAFETY_LESSON_12 } from '../data/lesson12';
import { SAFETY_LESSON_13 } from '../data/lesson13';
import { SAFETY_LESSON_14 } from '../data/lesson14';
import { SAFETY_SCREEN_GUIDES_B } from '../safetyScreenGuidesB';
import { SafetyLesson09Page, SafetyLesson10Page, SafetyLesson11Page, SafetyLesson12Page, SafetyLesson13Page, SafetyLesson14Page } from './BLessonPages';
import { CHECKLIST_TITLE, PRINCIPLES_TITLE, SafetyChecklistPage, SafetyPrinciplesPage } from './BReferencePages';

export const SAFETY_GROUP_B_PAGES: GroupPage[] = [
  { num: 9, page: { title: SAFETY_LESSON_09.title, short: 'L9', Component: SafetyLesson09Page, manualDone: true, guide: SAFETY_SCREEN_GUIDES_B.s09_heights_rigging } },
  { num: 10, page: { title: SAFETY_LESSON_10.title, short: 'L10', Component: SafetyLesson10Page, manualDone: true, guide: SAFETY_SCREEN_GUIDES_B.s10_electrical_fire } },
  { num: 11, page: { title: SAFETY_LESSON_11.title, short: 'L11', Component: SafetyLesson11Page, manualDone: true, guide: SAFETY_SCREEN_GUIDES_B.s11_ergonomics } },
  { num: 12, page: { title: SAFETY_LESSON_12.title, short: 'L12', Component: SafetyLesson12Page, manualDone: true, guide: SAFETY_SCREEN_GUIDES_B.s12_outdoor } },
  { num: 13, page: { title: SAFETY_LESSON_13.title, short: 'L13', Component: SafetyLesson13Page, manualDone: true, guide: SAFETY_SCREEN_GUIDES_B.s13_communication } },
  { num: 14, page: { title: SAFETY_LESSON_14.title, short: 'L14', Component: SafetyLesson14Page, manualDone: true, guide: SAFETY_SCREEN_GUIDES_B.s14_emergency } },
  { num: 16, page: { title: PRINCIPLES_TITLE, short: 'TEN', Component: SafetyPrinciplesPage, reading: true, guide: SAFETY_SCREEN_GUIDES_B.ref_principles } },
  { num: 17, page: { title: CHECKLIST_TITLE, short: 'LIST', Component: SafetyChecklistPage, reading: true, guide: SAFETY_SCREEN_GUIDES_B.ref_checklist } },
];
