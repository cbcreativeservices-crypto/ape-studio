/**
 * Grounding & Electrical Fundamentals Lab (owner decisions D1–D15,
 * docs/labs/grounding-electrical/DECISIONS.md) — PHASE 4 PILOT: the lab frame
 * and Lesson 1 only, reached ONLY from the web dev harness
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
import type { GroupPage } from './pages/groupTypes';
import { GROUP_A_PAGES } from './pages/groupA';
import { GROUP_B_PAGES } from './pages/groupB';
import { GROUP_C_PAGES } from './pages/groupC';

/** The lab's PagedLab id (its saved place: ape:grounding-electrical:v1).
 *  The deep link name of decision D12. */
export const GROUNDING_LAB_ID = 'grounding-electrical';
/** Decision D12. */
export const GROUNDING_LAB_TITLE = 'Grounding & Electrical Fundamentals';

/** How a lesson counts, said once on the what's-left screen. */
const HANDS_ON = 'A lesson counts once every one of its quick checks is answered correctly. NEXT moves on without counting it.';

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

export function GroundingElectricalLabScreen() {
  return (
    <GlossaryLinkProvider>
      <PagedLab
        labId={GROUNDING_LAB_ID}
        title={GROUNDING_LAB_TITLE}
        subtitle="Electricity, power and grounding in professional audio."
        pages={GROUNDING_PAGES}
        unitNoun="lesson"
        handsOnDetail={HANDS_ON}
        // A concept lab with screen guides: the ⓘ takes the chip's place.
        accuracy={false}
      />
    </GlossaryLinkProvider>
  );
}
