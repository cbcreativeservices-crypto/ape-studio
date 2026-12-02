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
import { SAFETY_GROUP_A_PAGES } from './pages/groupA';
import { SAFETY_GROUP_B_PAGES } from './pages/groupB';
import { SAFETY_GROUP_C_PAGES } from './pages/groupC';
import { SAFETY_GROUP_D_PAGES } from './pages/groupD';

export const SAFETY_LAB_ID = 'pro-audio-safety';
export const SAFETY_LAB_TITLE = 'Pro Audio Safety Lab';

const HANDS_ON = 'A lesson counts once its hands-on part and every quick check are done correctly. NEXT moves on without counting it.';

export const SAFETY_PAGES: PageDef[] = [...SAFETY_GROUP_A_PAGES, ...SAFETY_GROUP_B_PAGES, ...SAFETY_GROUP_C_PAGES, ...SAFETY_GROUP_D_PAGES]
  .sort((a, b) => a.num - b.num)
  .map((g) => g.page);

export function SafetyLabScreen() {
  return (
    <GlossaryLinkProvider>
      <PagedLab
        labId={SAFETY_LAB_ID}
        title={SAFETY_LAB_TITLE}
        subtitle="Protecting people, hearing and equipment on every job."
        pages={SAFETY_PAGES}
        unitNoun="lesson"
        handsOnDetail={HANDS_ON}
        accuracy={false}
      />
    </GlossaryLinkProvider>
  );
}
