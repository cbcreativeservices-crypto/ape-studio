/**
 * Grounding & Electrical Fundamentals Lab (owner decisions D1–D15,
 * docs/labs/grounding-electrical/DECISIONS.md): the lab frame, Lessons 1 to
 * 12 and the capstone (Lesson 1 here; the others in pages/groupA, groupB and
 * groupC), reached ONLY from the web dev harness
 * (`#labpreview/GroundingElectricalLab`). No Labs-menu row, no route in
 * RootNavigator and no credit wiring yet (Phase 6).
 *
 * The PagedLab shell (kit/PagedLab): the shared header (HOME / MENU format,
 * the ⓘ screen guide), the PREV / NEXT / CONTENTS strip, the in-flow NEXT at
 * the end of the reading, and the what's-left end screen after the last
 * page. CONTENTS lists only the pages that are built — no placeholder rows,
 * no promise of pages to come (owner rule: no future promises).
 *
 * Lesson 1 is a Rack Unit page (`rack`) that marks itself done (`manualDone`)
 * once every quick check is answered correctly; NEXT always moves on, and the
 * end screen lists it until then. Progress is this device's PagedLab copy
 * (ape:grounding-electrical:v1); credit is never removed.
 */
import { PagedLab, type PageDef } from '../kit/PagedLab';
import { GlossaryLinkProvider } from '../../../features/glossary/glossaryLink';
import { LESSON_01 } from './data/lesson01';
import { Lesson01Page } from './pages/Lesson01Page';
import { GROUNDING_SCREEN_GUIDES } from './groundingScreenGuides';
import { CAPSTONE_PASS_MIN_CORRECT } from './engine/evaluateCapstone';
import { withGuidePreview, type GroupPage } from './pages/groupTypes';
import { GROUP_A_PAGES } from './pages/groupA';
import { GROUP_B_PAGES } from './pages/groupB';
import { GROUP_C_PAGES } from './pages/groupC';

/** The lab's PagedLab id (its saved place: ape:grounding-electrical:v1).
 *  The deep link name of decision D12. */
export const GROUNDING_LAB_ID = 'grounding-electrical';
/** Decision D12. */
export const GROUNDING_LAB_TITLE = 'Grounding & Electrical Fundamentals';

/** How a lesson counts, said once on the what's-left screen. The capstone
 *  has no quick checks, so the line names its own rule too (audit G-C-007). */
const HANDS_ON = 'A lesson counts once every one of its quick checks is answered correctly. The capstone counts once you pass it. NEXT moves on without counting a page.';

/** The capstone row's own what's-left line (audit G-C-007, 2026-12-14): it
 *  counts on a pass, never on quick checks (CapstonePage → evaluateCapstone). */
export const CAPSTONE_LEFT_DETAIL = `Counts once you pass it: at least ${CAPSTONE_PASS_MIN_CORRECT} decisions correct and every stop-work decision correct, on the same attempt.`;

const LESSON_01_PAGE: GroupPage = {
  num: 1,
  page: {
    title: LESSON_01.title,
    short: 'L1',
    Component: Lesson01Page,
    manualDone: true,
    rack: true,
    guide: GROUNDING_SCREEN_GUIDES.l01_electricity,
  },
};

/** The built pages, in lesson order (capstone last, num 13). Each page group
 *  is owned by one builder (pages/groupA–C.ts); only what exists is listed. */
export const GROUNDING_PAGES: PageDef[] = [LESSON_01_PAGE, ...GROUP_A_PAGES, ...GROUP_B_PAGES, ...GROUP_C_PAGES]
  .sort((a, b) => a.num - b.num)
  .map((g) => g.page);

/** The same pages with each guide switched on: the dev web harness only
 *  (`#labpreview/GroundingElectricalLabGuide`). */
const GROUNDING_PAGES_GUIDE: PageDef[] = withGuidePreview(GROUNDING_PAGES);

export function GroundingElectricalLabScreen({ guidePreview = false }: { guidePreview?: boolean } = {}) {
  return (
    <GlossaryLinkProvider>
      <PagedLab
        labId={GROUNDING_LAB_ID}
        title={GROUNDING_LAB_TITLE}
        subtitle="Electricity, power and grounding in professional audio."
        pages={guidePreview ? GROUNDING_PAGES_GUIDE : GROUNDING_PAGES}
        unitNoun="lesson"
        handsOnDetail={HANDS_ON}
        // The capstone is the last page (num 13); every other row has no line of its own.
        pageDetail={(i) => (i === GROUNDING_PAGES.length - 1 ? CAPSTONE_LEFT_DETAIL : undefined)}
        // A concept lab with screen guides: the ⓘ takes the chip's place.
        accuracy={false}
      />
    </GlossaryLinkProvider>
  );
}
