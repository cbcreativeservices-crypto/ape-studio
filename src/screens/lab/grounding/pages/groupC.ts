/**
 * Grounding & Electrical lab — page group C (Phase 4, owner "Yes, build the rest", 2026-11-29).
 * Owned by ONE builder; the lab screen merges every group by lesson number
 * (GroundingElectricalLabScreen.tsx). Capstone = num 13. Only built pages are
 * listed — never a placeholder.
 *
 * Group C: the card lessons 2, 5, 9, 11 and 12 (pages/DecisionCards.tsx) and
 * the capstone. Each is a reading / decision page (no Rack Unit: none has a
 * live display) that marks itself done (`manualDone`): a lesson once every
 * quick check is answered correctly, the capstone on a pass.
 *
 * The capstone's lesson links need each lesson's PAGE INDEX. The lab screen
 * sorts the built pages by lesson number (Lesson 1, then groups A, B and C);
 * `groundingPageIndex` reads the same lists in the same way, so a link lands
 * on the lesson's page — or is plain text while that lesson has no page yet.
 */
import { createElement } from 'react';
import type { PageCtx } from '../../kit/PagedLab';
import type { GroupPage } from './groupTypes';
import { GROUP_A_PAGES } from './groupA';
import { GROUP_B_PAGES } from './groupB';
import { pageIndexOf } from './cardWalk';
import { LESSON_02 } from '../data/lesson02';
import { LESSON_05 } from '../data/lesson05';
import { LESSON_09 } from '../data/lesson09';
import { LESSON_11 } from '../data/lesson11';
import { LESSON_12 } from '../data/lesson12';
import { CAPSTONE_INTRO } from '../data/capstone';
import { GROUNDING_SCREEN_GUIDES_C } from '../groundingScreenGuidesC';
import { Lesson02Page } from './Lesson02Page';
import { Lesson05Page } from './Lesson05Page';
import { Lesson09Page } from './Lesson09Page';
import { Lesson11Page } from './Lesson11Page';
import { Lesson12Page } from './Lesson12Page';
import { CAPSTONE_NUM, CapstonePage } from './CapstonePage';

/** Lesson 1's page is the lab screen's own (num 1). */
const LESSON_01_NUM = 1;

/** The page index of lesson `num` (capstone = 13) among the built pages. */
export function groundingPageIndex(num: number): number | undefined {
  const nums = [LESSON_01_NUM, ...GROUP_A_PAGES.map((g) => g.num), ...GROUP_B_PAGES.map((g) => g.num), ...GROUP_C_PAGES.map((g) => g.num)];
  return pageIndexOf(nums, num);
}

function CapstoneEntry({ ctx }: { ctx: PageCtx }) {
  return createElement(CapstonePage, { ctx, lessonPage: groundingPageIndex });
}

export const GROUP_C_PAGES: GroupPage[] = [
  { num: 2, page: { title: LESSON_02.title, short: 'L2', Component: Lesson02Page, manualDone: true, guide: GROUNDING_SCREEN_GUIDES_C.l02_sources_ratings } },
  { num: 5, page: { title: LESSON_05.title, short: 'L5', Component: Lesson05Page, manualDone: true, guide: GROUNDING_SCREEN_GUIDES_C.l05_faults_protection } },
  { num: 9, page: { title: LESSON_09.title, short: 'L9', Component: Lesson09Page, manualDone: true, guide: GROUNDING_SCREEN_GUIDES_C.l09_routing } },
  { num: 11, page: { title: LESSON_11.title, short: 'L11', Component: Lesson11Page, manualDone: true, guide: GROUNDING_SCREEN_GUIDES_C.l11_troubleshooting } },
  { num: 12, page: { title: LESSON_12.title, short: 'L12', Component: Lesson12Page, manualDone: true, guide: GROUNDING_SCREEN_GUIDES_C.l12_safe_operation } },
  { num: CAPSTONE_NUM, page: { title: CAPSTONE_INTRO.title, short: 'CAP', Component: CapstoneEntry, manualDone: true, guide: GROUNDING_SCREEN_GUIDES_C.capstone } },
];
