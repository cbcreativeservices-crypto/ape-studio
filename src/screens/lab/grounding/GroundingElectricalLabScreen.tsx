/**
 * Grounding & Electrical Fundamentals Lab (owner decisions D1–D15,
 * docs/labs/grounding-electrical/DECISIONS.md): the lab frame, Lessons 1 to
 * 12 and the capstone (Lesson 1 here; the others in pages/groupA, groupB and
 * groupC), reached from the web dev harness
 * (`#labpreview/GroundingElectricalLab`) and, since Phase 6 (owner's go
 * 2026-12-15), from its own route and deep link (`labs/grounding-electrical`)
 * and from its Labs-menu row under Safety & Electrical, which is hidden on
 * store builds until the owner approves (safetyElectricalVisible, labCatalog).
 *
 * CREDIT (Phase 6): one unit per page, `p1` … `p13`, under the key
 * af_grounding_electrical (units.ts; the Connector Select pattern). A page's
 * unit is banked when the page counts by its own done rule, and pages already
 * done on this device are banked on mount. The server row does not exist yet:
 * the finished lab stays unsent and is retried (labCompletion.ts).
 *
 * The PagedLab shell (kit/PagedLab): the shared header (HOME / MENU format,
 * the ⓘ screen guide), the PREV / NEXT / CONTENTS strip, the in-flow NEXT at
 * the end of the reading, and the what's-left end screen after the last
 * page. CONTENTS lists only the pages that are built — no placeholder rows,
 * no promise of pages to come (owner rule: no future promises).
 *
 * Lesson 1 is a Rack Unit page (`rack`) that marks itself done (`manualDone`)
 * once every quick check is answered correctly AND its hands-on step has been
 * done once (owner answers D1 + D5, 2026-12-15; pages/handsOnGoal.ts: Lessons
 * 1, 3, 4, 6, 7, 8 and 10); NEXT always moves on, and the end screen lists it
 * until then. Progress is this device's PagedLab copy
 * (ape:grounding-electrical:v1); credit is never removed.
 *
 * START OVER (PRACTICE) starts a new run (`run`, the Safety lab's pattern):
 * the capstone's answers kept for the visit are dropped (capstoneVisit.ts) and
 * the page showing is drawn fresh, so nothing answered or reached before the
 * START OVER can count after it.
 */
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { PagedLab, type PageCtx, type PageDef } from '../kit/PagedLab';
import { colors, fonts } from '../../../theme/tokens';
import { markLabUnit, registerLabUnits } from '../../../features/lab/labCompletion';
import { loadPagedProgress } from '../../../features/lab/pagedProgress';
import { GROUNDING_CREDIT_UNITS, GROUNDING_LAB_KEY, GROUNDING_PAGE_COUNT } from './units';
import { GlossaryLinkProvider } from '../../../features/glossary/glossaryLink';
import { LESSON_01 } from './data/lesson01';
import { Lesson01Page } from './pages/Lesson01Page';
import { GROUNDING_SCREEN_GUIDES } from './groundingScreenGuides';
import { CAPSTONE_PASS_MIN_CORRECT } from './engine/evaluateCapstone';
import { withGuidePreview, type GroupPage } from './pages/groupTypes';
import { forgetCapstoneWork } from './pages/capstoneVisit';
import { GROUP_A_PAGES } from './pages/groupA';
import { GROUP_B_PAGES } from './pages/groupB';
import { GROUP_C_PAGES } from './pages/groupC';

/** The lab's PagedLab id (its saved place: ape:grounding-electrical:v1).
 *  The deep link name of decision D12. */
export const GROUNDING_LAB_ID = 'grounding-electrical';
/** Decision D12. */
export const GROUNDING_LAB_TITLE = 'Grounding & Electrical Fundamentals';
/** The lab's one-line subtitle: the first page's opening line, and the lab's
 *  blurb on the Labs menu (labCatalog.ts carries the same words). */
export const GROUNDING_LAB_SUBTITLE = 'Electricity, power and grounding in professional audio.';

/** How a lesson counts, said once on the what's-left screen. The capstone
 *  has no quick checks, so the line names its own rule too (audit G-C-007).
 *  The second sentence is the hands-on rule (owner answers D1 + D5, 2026-12-15):
 *  the lessons with controls in the dock (pages/handsOnGoal.ts). */
const HANDS_ON = 'A lesson counts once every one of its quick checks is answered correctly. A lesson with controls in the dock also needs one hands-on step; that lesson names the step under its quick checks. The capstone counts once you pass it. NEXT moves on without counting the page.';

/** The capstone row's own what's-left line (audit G-C-007, 2026-12-14): it
 *  counts on a pass, never on quick checks (CapstonePage → evaluateCapstone). */
export const CAPSTONE_LEFT_DETAIL = `Counts once you pass it: at least ${CAPSTONE_PASS_MIN_CORRECT} decisions correct and every stop-work decision correct, on the same attempt.`;

/**
 * THE SUBTITLE IS SHOWN (owner's answer D5, 2026-12-15; audit G-C-012). The
 * shell prints a lab's subtitle at the top of its FIRST page, but only on a
 * scrolling page; Lesson 1 is a Rack Unit page, which the shell hands the
 * whole height, so the line was written and never drawn. It is drawn here, in
 * the same place and the same type (kit/PagedLab `subtitle`): the first line
 * under the header, above the rack.
 */
function Lesson01WithSubtitle({ ctx, walkHost = false }: { ctx: PageCtx; walkHost?: boolean }) {
  return (
    <View style={styles.firstPage}>
      <Text style={styles.subtitle}>{GROUNDING_LAB_SUBTITLE}</Text>
      <View style={styles.firstPageRack}>
        <Lesson01Page ctx={ctx} walkHost={walkHost} />
      </View>
    </View>
  );
}

const LESSON_01_PAGE: GroupPage = {
  num: 1,
  page: {
    title: LESSON_01.title,
    short: 'L1',
    Component: Lesson01WithSubtitle,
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

if (__DEV__ && GROUNDING_PAGES.length !== GROUNDING_PAGE_COUNT) {
  // units.ts feeds the boot-loaded completion store (React-free), so it
  // can't import the page arrays — this keeps the two counts honest.
  throw new Error(
    `Grounding lab page count drifted: GROUNDING_PAGES has ${GROUNDING_PAGES.length}, units.ts says ${GROUNDING_PAGE_COUNT}. ` +
      'Update GROUNDING_PAGE_COUNT in src/screens/lab/grounding/units.ts.',
  );
}

/** The same pages with each guide switched on: what the REAL APP shows (the
 *  route, GroundingElectricalLabRoute, which the Labs-menu row and the deep
 *  link both open) and the dev web harness's `#labpreview/GroundingElectricalLabGuide`. */
const GROUNDING_PAGES_GUIDE: PageDef[] = withGuidePreview(GROUNDING_PAGES);

export function GroundingElectricalLabScreen({ guidePreview = false }: { guidePreview?: boolean } = {}) {
  // Lab-credit bridge (Connector Select pattern): register the unit set, then
  // back-fill from pagedProgress so a device that already finished pages
  // banks credit without re-walking. markLabUnit is idempotent and
  // preview-guarded, so replaying every visit is safe.
  useEffect(() => {
    registerLabUnits(GROUNDING_LAB_KEY, GROUNDING_CREDIT_UNITS);
    let alive = true;
    void loadPagedProgress(GROUNDING_LAB_ID).then((p) => {
      if (!alive) return;
      for (const i of p.completed) if (i < GROUNDING_PAGE_COUNT) markLabUnit(GROUNDING_LAB_KEY, `p${i + 1}`);
    });
    return () => {
      alive = false;
    };
  }, []);

  const onPageDone = useCallback((index: number) => {
    markLabUnit(GROUNDING_LAB_KEY, `p${index + 1}`);
  }, []);

  // START OVER while page 1 is showing: the same page stayed mounted, so Lesson 1 kept its old answers (and its
  // hands-on step "reached") on screen and could not be counted again until the student left it. A new run is a
  // new lab: nothing answered, nothing reached (the Safety lab's S2-014 fix, SafetyLabScreen `run`).
  const [run, setRun] = useState(0);
  const onStartOver = useCallback(() => {
    // The capstone's answers kept for the visit go with the run (owner answers F3 + B6; capstoneVisit.ts).
    forgetCapstoneWork();
    setRun((n) => n + 1);
  }, []);

  return (
    <GlossaryLinkProvider>
      <PagedLab
        key={run}
        labId={GROUNDING_LAB_ID}
        title={GROUNDING_LAB_TITLE}
        subtitle={GROUNDING_LAB_SUBTITLE}
        pages={guidePreview ? GROUNDING_PAGES_GUIDE : GROUNDING_PAGES}
        unitNoun="lesson"
        onPageDone={onPageDone}
        creditLabKey={GROUNDING_LAB_KEY}
        onStartOver={onStartOver}
        handsOnDetail={HANDS_ON}
        // The capstone is the last page (num 13); every other row has no line of its own.
        pageDetail={(i) => (i === GROUNDING_PAGES.length - 1 ? CAPSTONE_LEFT_DETAIL : undefined)}
        // A concept lab with screen guides: the ⓘ takes the chip's place.
        accuracy={false}
      />
    </GlossaryLinkProvider>
  );
}

/** The lab as a navigation route (Phase 6, owner's go 2026-12-15): each page's
 *  guide is ON, exactly as in the harness's `…LabGuide` preview. A route is handed
 *  navigation props, never `guidePreview`, so the route has this component of its own.
 *  THE REAL APP ONLY EVER MOUNTS THIS: the navigator registers it, and the Labs-menu
 *  row and the deep link both open the route, so a learner always has the guides. */
export function GroundingElectricalLabRoute() {
  return <GroundingElectricalLabScreen guidePreview />;
}

const styles = StyleSheet.create({
  firstPage: { flex: 1 },
  firstPageRack: { flex: 1 },
  // kit/PagedLab `subtitle`, with the scrolling page's own side padding.
  subtitle: { color: colors.textSub, fontFamily: fonts.barlowRegular, fontSize: 12.5, marginBottom: 2, paddingHorizontal: 16, paddingTop: 6 },
});
