/**
 * Pro Audio Safety Lab — page group D (owner build go 2026-12-01). Owned by ONE
 * builder; the lab screen merges every group by page number. Only built pages
 * are listed — never a placeholder.
 *
 * Group D: page 15 (Lesson 15, Safety Inspector: practice cards, then the
 * inspection engine with all eight sites in guided practice) and page 18 (the
 * final practical assessment: decisions F01–F18, then one unmarked final
 * inspection). Both are reading / decision pages that mark themselves done
 * (`manualDone`).
 *
 * The lesson links need each lesson's PAGE INDEX. The lab screen sorts every
 * group's built pages by number (SafetyLabScreen.tsx); `safetyPageIndex`
 * reads the same lists in the same way, so a link lands on the lesson's page
 * — or is plain text while that lesson has no page yet.
 */
import { createElement } from 'react';
import type { PageCtx } from '../../kit/PagedLab';
import type { GroupPage } from '../../grounding/pages/groupTypes';
import { pageIndexOf } from '../../grounding/pages/cardWalk';
import { SAFETY_GROUP_A_PAGES } from './groupA';
import { SAFETY_GROUP_B_PAGES } from './groupB';
import { SAFETY_GROUP_C_PAGES } from './groupC';
import { SAFETY_LESSON_15 } from '../data/lesson15';
import { ASSESSMENT_INTRO } from '../data/assessment';
import { SAFETY_SCREEN_GUIDES_D } from '../safetyScreenGuidesD';
import { INSPECTOR_NUM, SafetyInspectorPage } from './SafetyInspectorPage';
import { ASSESSMENT_NUM, SafetyAssessmentPage } from './SafetyAssessmentPage';

/** The page index of page `num` (lessons 1–15, reference 16–17, assessment 18)
 *  among the built pages. */
export function safetyPageIndex(num: number): number | undefined {
  const nums = [...SAFETY_GROUP_A_PAGES, ...SAFETY_GROUP_B_PAGES, ...SAFETY_GROUP_C_PAGES, ...SAFETY_GROUP_D_PAGES].map((g) => g.num);
  return pageIndexOf(nums, num);
}

function InspectorEntry({ ctx, walkHost = false }: { ctx: PageCtx; walkHost?: boolean }) {
  return createElement(SafetyInspectorPage, { ctx, lessonPage: safetyPageIndex, walkHost });
}

function AssessmentEntry({ ctx }: { ctx: PageCtx }) {
  return createElement(SafetyAssessmentPage, { ctx, lessonPage: safetyPageIndex });
}

export const SAFETY_GROUP_D_PAGES: GroupPage[] = [
  { num: INSPECTOR_NUM, page: { title: SAFETY_LESSON_15.title, short: 'L15', Component: InspectorEntry, manualDone: true, guide: SAFETY_SCREEN_GUIDES_D.s15_inspector } },
  { num: ASSESSMENT_NUM, page: { title: ASSESSMENT_INTRO.title, short: 'FINAL', Component: AssessmentEntry, manualDone: true, guide: SAFETY_SCREEN_GUIDES_D.assessment } },
];
