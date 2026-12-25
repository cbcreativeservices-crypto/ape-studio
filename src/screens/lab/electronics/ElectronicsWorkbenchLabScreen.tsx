/**
 * Electronics Workbench Lab (third of the three new required Audio
 * Fundamentals labs, must-do D89; docs/labs/electronics-workbench/
 * DECISIONS.md): the lab frame, its lessons and its service-bench cases.
 * LISTED 2026-12-20 [MD:D89] (Phase 6, owner's go): an OPTIONAL members-only
 * Training lab under Audio Electronics (E1); route ElectronicsWorkbenchLab
 * (ElectronicsWorkbenchLabRoute, guides on); credit tr_electronics_bench, the
 * P12 key (E23), once every page is done (labDoneKey). The Labs-menu row is
 * behind the lab's own hidden switch (../electronicsBenchGate.ts), OFF.
 * The dev web harness still opens it at `#labpreview/ElectronicsWorkbenchLab`.
 *
 * The PagedLab shell (kit/PagedLab): the shared header (HOME / MENU format),
 * the PREV / NEXT / CONTENTS strip, the in-flow NEXT at the end of each page
 * and the what's-left end screen. CONTENTS lists only the pages that are
 * built (pages/registry.tsx): no placeholder rows.
 *
 * Every page marks itself done (`manualDone`): a lesson once its task (or
 * its cards) and its three quick checks are right, a case once every job is
 * passed. NEXT always moves on; the end screen lists what is still open.
 * Progress is this device's PagedLab copy (ape:electronics-workbench:v1).
 */
import { Text, View } from 'react-native';
import { PagedLab, type PageCtx, type PageDef } from '../kit/PagedLab';
import { GlossaryLinkProvider } from '../../../features/glossary/glossaryLink';
import { trainingKeyFor } from '../../../features/lab/trainingLabKeys';
import { withGuidePreview } from '../grounding/pages/groupTypes';
import { ELECTRONICS_LESSONS } from './data';
import { BenchLessonPage } from './pages/BenchLessonPage';
import { CardsLessonPage } from './pages/CardsLessonPage';
import { CasePage } from './pages/CasePage';
import { clearEwMemory } from './pages/pageMemory';
import { CARD_FIGURES, CASE_BENCHES, LESSON_BENCHES, LESSON_SCREEN_GUIDES, LESSON_WALKS } from './pages/registry';

/** The lab's PagedLab id (its saved place on this device). Not a credit key. */
export const ELECTRONICS_PAGED_ID = 'electronics-workbench';
export const ELECTRONICS_LAB_TITLE = 'Electronics Workbench';

const HANDS_ON = 'A lesson counts once its task is done and every one of its quick checks is answered correctly. A case counts once every one of its jobs is passed. NEXT moves on without counting the page.';

type PageProps = { ctx: PageCtx; walkHost?: boolean };

function lessonPages(): PageDef[] {
  const out: PageDef[] = [];
  for (const L of ELECTRONICS_LESSONS) {
    const walk = LESSON_WALKS[L.num];
    const guide = LESSON_SCREEN_GUIDES[L.num];
    const bench = LESSON_BENCHES[L.num];
    const figure = CARD_FIGURES[L.num];
    const caseBench = CASE_BENCHES.find((b) => b.lesson?.num === L.num);
    if (L.interaction.kind === 'simulator' && bench) {
      const Component = ({ ctx, walkHost }: PageProps) => <BenchLessonPage bench={bench} ctx={ctx} walk={walk} walkHost={walkHost} />;
      out.push({ title: L.title, short: `L${L.num}`, Component, manualDone: true, rack: true, guide });
    } else if (L.interaction.kind === 'simulator' && caseBench) {
      // Lesson 20: the lesson runs on the service-bench case page.
      const Component = ({ ctx, walkHost }: PageProps) => <CasePage bench={caseBench} ctx={ctx} walk={walk} walkHost={walkHost} />;
      out.push({ title: L.title, short: `L${L.num}`, Component, manualDone: true, rack: true, guide });
    } else if (L.interaction.kind === 'cards' && figure) {
      const Component = ({ ctx, walkHost }: PageProps) => <CardsLessonPage L={L} ctx={ctx} figure={figure.figure()} cardFigure={figure.cardFigure} walk={walk} walkHost={walkHost} />;
      out.push({ title: L.title, short: `L${L.num}`, Component, manualDone: true, guide });
    }
  }
  return out;
}

/** The final cases (a case bench with a `lesson` is Lesson 20's and is listed with the lessons). */
function casePages(): PageDef[] {
  return CASE_BENCHES.filter((b) => !b.lesson).map((bench, i) => ({
    title: bench.def.title,
    short: `C${i + 1}`,
    Component: ({ ctx }: PageProps) => <CasePage bench={bench} ctx={ctx} />,
    manualDone: true,
    rack: true,
  }));
}

/** The built pages: lessons in order, then the cases. */
export const ELECTRONICS_PAGES: PageDef[] = [...lessonPages(), ...casePages()];

/** The same pages with each lesson's guided walk switched on: the dev web harness only. */
const ELECTRONICS_PAGES_GUIDE: PageDef[] = withGuidePreview(ELECTRONICS_PAGES);

export function ElectronicsWorkbenchLabScreen({ guidePreview = false }: { guidePreview?: boolean } = {}) {
  // The shell needs at least one page. With nothing registered (pages/registry.tsx) the dev harness shows this
  // line instead of a blank screen; the lab is not on any menu until every page is built.
  if (!ELECTRONICS_PAGES.length) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: '#0b0c10' }}>
        <Text style={{ color: '#d8dae0', fontSize: 15, textAlign: 'center' }}>No page of this lab is registered yet.</Text>
      </View>
    );
  }
  return (
    <GlossaryLinkProvider>
      <PagedLab
        labId={ELECTRONICS_PAGED_ID}
        title={ELECTRONICS_LAB_TITLE}
        subtitle="Circuits, parts and bench measurements for audio work."
        pages={guidePreview ? ELECTRONICS_PAGES_GUIDE : ELECTRONICS_PAGES}
        unitNoun="lesson"
        handsOnDetail={HANDS_ON}
        accuracy={false}
        onStartOver={clearEwMemory}
        // CERTIFICATE CREDIT (Phase 6, 2026-12-20): tr_electronics_bench once every page is done. A page is
        // done only on a real pass (its task and quick checks, or every job of a case), never on viewing.
        labDoneKey={trainingKeyFor('ElectronicsWorkbenchLab')}
      />
    </GlossaryLinkProvider>
  );
}

/** The lab as a navigation route (Phase 6, owner's go 2026-12-20): each lesson's guide is ON, exactly as in
 *  the harness's `…LabGuide` preview (the Grounding pattern). A route is handed navigation props, never
 *  `guidePreview`, so the route has this component of its own. The navigator registers ONLY this. */
export function ElectronicsWorkbenchLabRoute() {
  return <ElectronicsWorkbenchLabScreen guidePreview />;
}
