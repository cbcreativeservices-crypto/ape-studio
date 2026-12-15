/**
 * Pro Audio Safety Lab (owner build go 2026-12-01; spec
 * Downloads/Professional_Audio_Safety_Lab_Claude_Handoff.md; decisions
 * docs/labs/pro-audio-safety/DECISIONS.md, defaults PAUSED for the owner's review).
 * Web harness (#labpreview/SafetyLab) and, since Phase 6 (owner's go 2026-12-15), its own route and
 * deep link (labs/pro-audio-safety) and its Labs-menu row, first under Safety & Electrical, which is
 * hidden on store builds until the owner approves (safetyElectricalVisible, labCatalog).
 *
 * CREDIT (Phase 6): one unit per counted page under the key af_pro_audio_safety (units.ts; the
 * Connector Select pattern): p1 … p15 and p18. The reference pages 16 and 17 are reading only and are
 * not units. A page's unit is banked when the page counts by its own done rule, and pages already done
 * on this device are banked on mount. The server row does not exist yet: the finished lab stays unsent
 * and is retried (labCompletion.ts).
 *
 * Page numbers: lessons 1–15 = 1–15; reference pages 16–17; final assessment 18.
 */
import { PagedLab, type PageDef } from '../kit/PagedLab';
import { GlossaryLinkProvider } from '../../../features/glossary/glossaryLink';
import { useCallback, useEffect, useState } from 'react';
import { markLabUnit, registerLabUnits } from '../../../features/lab/labCompletion';
import { loadPagedProgress } from '../../../features/lab/pagedProgress';
import { SAFETY_CREDIT_UNITS, SAFETY_LAB_KEY, SAFETY_PAGE_COUNT } from './units';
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

if (__DEV__ && SAFETY_PAGES.length !== SAFETY_PAGE_COUNT) {
  // units.ts feeds the boot-loaded completion store (React-free), so it
  // can't import the page arrays — this keeps the two counts honest.
  throw new Error(
    `Safety lab page count drifted: SAFETY_PAGES has ${SAFETY_PAGES.length}, units.ts says ${SAFETY_PAGE_COUNT}. ` +
      'Update SAFETY_PAGE_COUNT (and SAFETY_REFERENCE_PAGES) in src/screens/lab/safety/units.ts.',
  );
}

/** A page's credit unit, by its 0-based index: `p<n>` for a counted page, undefined for a
 *  reference page (16 and 17), which is never a unit. Read from the unit list itself. */
export function safetyCreditUnit(index: number): string | undefined {
  const unit = `p${index + 1}`;
  return SAFETY_CREDIT_UNITS.includes(unit) ? unit : undefined;
}

/** The same pages with each guide switched on: what the REAL APP shows (the route,
 *  ProAudioSafetyLabRoute, which the Labs-menu row and the deep link both open) and the dev web
 *  harness's `#labpreview/SafetyLabGuide`. */
const SAFETY_PAGES_GUIDE: PageDef[] = withGuidePreview(SAFETY_PAGES);

export function SafetyLabScreen({ guidePreview = false }: { guidePreview?: boolean } = {}) {
  // Lab-credit bridge (Connector Select pattern): register the unit set, then back-fill from
  // pagedProgress so a device that already finished pages banks credit without re-walking.
  // markLabUnit is idempotent and preview-guarded, so replaying every visit is safe.
  useEffect(() => {
    registerLabUnits(SAFETY_LAB_KEY, SAFETY_CREDIT_UNITS);
    let alive = true;
    void loadPagedProgress(SAFETY_LAB_ID).then((p) => {
      if (!alive) return;
      for (const i of p.completed) {
        const unit = safetyCreditUnit(i);
        if (unit) markLabUnit(SAFETY_LAB_KEY, unit);
      }
    });
    return () => {
      alive = false;
    };
  }, []);

  const onPageDone = useCallback((index: number) => {
    const unit = safetyCreditUnit(index);
    if (unit) markLabUnit(SAFETY_LAB_KEY, unit);
  }, []);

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
        onPageDone={onPageDone}
        creditLabKey={SAFETY_LAB_KEY}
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

/** The lab as a navigation route (Phase 6, owner's go 2026-12-15): each page's
 *  guide is ON, exactly as in the harness's `…LabGuide` preview. A route is handed
 *  navigation props, never `guidePreview`, so the route has this component of its own.
 *  THE REAL APP ONLY EVER MOUNTS THIS: the navigator registers it, and the Labs-menu
 *  row and the deep link both open the route, so a learner always has the guides. */
export function ProAudioSafetyLabRoute() {
  return <SafetyLabScreen guidePreview />;
}
