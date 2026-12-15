/**
 * Pro Audio Safety Lab — page group C (owner build go 2026-12-01). Owned by ONE
 * builder; the lab screen merges every group by page number. Only built pages
 * are listed — never a placeholder.
 *
 * Group C: Lesson 2 (the Daily Sound Exposure Planner) and Lesson 7 (the
 * static stability model) — Rack Unit pages that mark themselves done once
 * every quick check is right AND the simulator has once been in the state the
 * guide's last step asks for (owner answer D1, 2026-12-15; simGoal.ts), each
 * with its screen guide (safetyScreenGuidesC.ts).
 */
import type { GroupPage } from '../../grounding/pages/groupTypes';
import { SAFETY_LESSON_02 } from '../data/lesson02';
import { SAFETY_LESSON_07 } from '../data/lesson07';
import { SAFETY_SCREEN_GUIDES_C } from '../safetyScreenGuidesC';
import { SafetyLesson02Page } from './SafetyLesson02Page';
import { SafetyLesson07Page } from './SafetyLesson07Page';

export const SAFETY_GROUP_C_PAGES: GroupPage[] = [
  {
    num: 2,
    page: { title: SAFETY_LESSON_02.title, short: 'L2', Component: SafetyLesson02Page, manualDone: true, rack: true, guide: SAFETY_SCREEN_GUIDES_C.s02_hearing },
  },
  {
    num: 7,
    page: { title: SAFETY_LESSON_07.title, short: 'L7', Component: SafetyLesson07Page, manualDone: true, rack: true, guide: SAFETY_SCREEN_GUIDES_C.s07_stability },
  },
];
