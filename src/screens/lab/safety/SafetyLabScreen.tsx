/**
 * Pro Audio Safety Lab (owner build go 2026-12-01; spec
 * Downloads/Professional_Audio_Safety_Lab_Claude_Handoff.md; decisions
 * docs/labs/pro-audio-safety/DECISIONS.md, defaults PAUSED for the owner's review).
 * Web harness only (#labpreview/SafetyLab): no Labs-menu row, no route, no credit.
 *
 * Page numbers: lessons 1–15 = 1–15; reference pages 16–17; final assessment 18.
 */
import { PagedLab, type PageDef } from '../kit/PagedLab';
import { GlossaryLinkProvider } from '../../../features/glossary/glossaryLink';
import { useState } from 'react';
import { sessionCarryEpoch } from '../../../features/lab/sessionCarry';
import { createSafetySession } from './engine/sessionUnits';
import { SafetySessionContext } from './pages/safetySession';
import { SAFETY_GROUP_A_PAGES } from './pages/groupA';
import { SAFETY_GROUP_B_PAGES } from './pages/groupB';
import { SAFETY_GROUP_C_PAGES } from './pages/groupC';
import { SAFETY_GROUP_D_PAGES } from './pages/groupD';
import { withGuidePreview } from '../grounding/pages/groupTypes';
import { INSPECTOR_NUM } from './pages/SafetyInspectorPage';
import { ASSESSMENT_NUM } from './pages/SafetyAssessmentPage';
import { safetyPageIndex } from './pages/groupD';

export const SAFETY_LAB_ID = 'pro-audio-safety';
export const SAFETY_LAB_TITLE = 'Pro Audio Safety Lab';

const HANDS_ON = 'A lesson counts once its hands-on part and every quick check are done correctly. NEXT moves on without counting it.';

export const SAFETY_PAGES: PageDef[] = [...SAFETY_GROUP_A_PAGES, ...SAFETY_GROUP_B_PAGES, ...SAFETY_GROUP_C_PAGES, ...SAFETY_GROUP_D_PAGES]
  .sort((a, b) => a.num - b.num)
  .map((g) => g.page);

/**
 * The what's-left screen: two rows count on more than "its hands-on part and
 * every quick check", so each gets its own line, true to the page's own done
 * rule (pass-1 redo 2026-12-14, S-CODE-009; the Grounding capstone's model).
 *   Lesson 15: every practice card and quick check right AND a passed guided
 *     inspection of each REQUIRED site (units.ts REQUIRED_INSPECTIONS; a test
 *     holds the line to those sites' own titles);
 *   FINAL: no quick checks at all; both parts passed (assessmentPassed).
 */
export const INSPECTOR_LEFT_DETAIL = 'Counts once every practice card and quick check is right and you have passed guided inspections of the Recording Studio and of Touring Load-In and Load-Out.';
export const ASSESSMENT_LEFT_DETAIL = 'Counts once both parts are passed: Part 1, the decisions, and Part 2, the final inspection.';
export function safetyPageDetail(index: number): string | undefined {
  if (index === safetyPageIndex(INSPECTOR_NUM)) return INSPECTOR_LEFT_DETAIL;
  if (index === safetyPageIndex(ASSESSMENT_NUM)) return ASSESSMENT_LEFT_DETAIL;
  return undefined;
}

/** The same pages with each guide switched on: the dev web harness only
 *  (`#labpreview/SafetyLabGuide`). */
const SAFETY_PAGES_GUIDE: PageDef[] = withGuidePreview(SAFETY_PAGES);

export function SafetyLabScreen({ guidePreview = false }: { guidePreview?: boolean } = {}) {
  // What was passed in THIS VISIT (the assessment's two gates, the required
  // guided inspections) is kept here, outside the pages, for as long as the lab
  // screen is mounted (audit S-C-001 / S-C-002): leaving page 18 or Lesson 15
  // by PREV / NEXT / CONTENTS or a lesson link no longer loses a pass. Memory
  // only: no storage, no server, no credit. A sign-out empties it (the epoch),
  // and so does START OVER (onStartOver): a fresh practice run starts fresh.
  const [session] = useState(() => createSafetySession(sessionCarryEpoch));
  // START OVER while page 1 is showing (S2-014): the same page stayed mounted, so Lesson 1 kept its old answers on
  // screen and could not be counted again until the student left it. A new run is a new lab: nothing answered.
  const [run, setRun] = useState(0);
  const lab = (
    <GlossaryLinkProvider>
      <PagedLab
        key={run}
        labId={SAFETY_LAB_ID}
        title={SAFETY_LAB_TITLE}
        subtitle="Protecting people, hearing and equipment on every job."
        pages={guidePreview ? SAFETY_PAGES_GUIDE : SAFETY_PAGES}
        unitNoun="lesson"
        handsOnDetail={HANDS_ON}
        pageDetail={safetyPageDetail}
        accuracy={false}
        onStartOver={() => {
          session.reset();
          setRun((n) => n + 1);
        }}
      />
    </GlossaryLinkProvider>
  );
  return <SafetySessionContext.Provider value={session}>{lab}</SafetySessionContext.Provider>;
}
