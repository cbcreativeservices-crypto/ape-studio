/**
 * Grounding & Electrical lab — page group B (Phase 4, owner "Yes, build the
 * rest", 2026-11-29): Lessons 7, 8 and 10. Owned by ONE builder; the lab
 * screen merges every group by lesson number (GroundingElectricalLabScreen.tsx).
 * Capstone = num 13. Only built pages are listed — never a placeholder.
 *
 * Each page is a Rack Unit page (`rack`) that marks itself done
 * (`manualDone`) once every quick check is answered correctly, with its
 * screen guide (groundingScreenGuidesB.ts).
 */
import type { GroupPage } from './groupTypes';
import { LESSON_07 } from '../data/lesson07';
import { LESSON_08 } from '../data/lesson08';
import { LESSON_10 } from '../data/lesson10';
import { GROUNDING_SCREEN_GUIDES_B } from '../groundingScreenGuidesB';
import { Lesson07Page } from './Lesson07Page';
import { Lesson08Page } from './Lesson08Page';
import { Lesson10Page } from './Lesson10Page';

export const GROUP_B_PAGES: GroupPage[] = [
  {
    num: 7,
    page: { title: LESSON_07.title, short: 'L7', Component: Lesson07Page, manualDone: true, rack: true, guide: GROUNDING_SCREEN_GUIDES_B.l07_shields_phantom },
  },
  {
    num: 8,
    page: { title: LESSON_08.title, short: 'L8', Component: Lesson08Page, manualDone: true, rack: true, guide: GROUNDING_SCREEN_GUIDES_B.l08_ground_loops },
  },
  {
    num: 10,
    page: { title: LESSON_10.title, short: 'L10', Component: Lesson10Page, manualDone: true, rack: true, guide: GROUNDING_SCREEN_GUIDES_B.l10_hum_buzz },
  },
];
