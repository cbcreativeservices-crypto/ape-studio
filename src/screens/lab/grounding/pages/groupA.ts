/**
 * Grounding & Electrical lab — page group A (Phase 4, owner "Yes, build the rest", 2026-11-29).
 * Owned by ONE builder; the lab screen merges every group by lesson number
 * (GroundingElectricalLabScreen.tsx). Capstone = num 13. Only built pages are
 * listed — never a placeholder.
 *
 * Group A: Lesson 3 (Loads and power distribution), Lesson 4 (Grounding,
 * bonding and fault paths), Lesson 6 (Balanced and unbalanced connections) —
 * Rack Unit pages that mark themselves done once every quick check is right,
 * each with its screen guide (groundingScreenGuidesA.ts).
 */
import type { GroupPage } from './groupTypes';
import { LESSON_03 } from '../data/lesson03';
import { LESSON_04 } from '../data/lesson04';
import { LESSON_06 } from '../data/lesson06';
import { GROUNDING_SCREEN_GUIDES_A } from '../groundingScreenGuidesA';
import { Lesson03Page } from './Lesson03Page';
import { Lesson04Page } from './Lesson04Page';
import { Lesson06Page } from './Lesson06Page';

export const GROUP_A_PAGES: GroupPage[] = [
  {
    num: 3,
    page: { title: LESSON_03.title, short: 'L3', Component: Lesson03Page, manualDone: true, rack: true, guide: GROUNDING_SCREEN_GUIDES_A.l03_distribution },
  },
  {
    num: 4,
    page: { title: LESSON_04.title, short: 'L4', Component: Lesson04Page, manualDone: true, rack: true, guide: GROUNDING_SCREEN_GUIDES_A.l04_grounding_paths },
  },
  {
    num: 6,
    page: { title: LESSON_06.title, short: 'L6', Component: Lesson06Page, manualDone: true, rack: true, guide: GROUNDING_SCREEN_GUIDES_A.l06_balanced },
  },
];
