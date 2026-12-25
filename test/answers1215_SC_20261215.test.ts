/**
 * Owner answers 2026-12-15 (tap choices in chat), fixers SC and SC2: the Safety
 * lab's DRAWINGS, lesson pages and guide text (src/screens/lab/safety/art/**,
 * pages/**, safetyScreenGuides*.ts). Each pin names its question id from
 * Downloads/2026-12-14_GROUNDING_SAFETY_AUDIT_QUESTIONS.
 *
 *   C2  Lesson 7: STATUS reads HOLD at THRESHOLD and at OUTSIDE (CONDITION NONE),
 *       and the plate, the red box and the guide say the same.
 *   D1  Lessons 2 and 7 count only once the quick checks are right AND the
 *       guide's last screen state has been reached once.
 *   B8  Lesson 3: each tag follows its own card, in any order; LIMITER stays
 *       UNKNOWN; the guide clears the cards when it starts.
 *   A5  Lesson 3: the FEEDBACK FAULT marker is lit, steady, on the spike card.
 *   B9  Lesson 11: the low display and the long reach are drawn fixed once
 *       their cards are right; RAISE IT HERE shows only after a right answer.
 *   A4  Lesson 9: the paper tag reads TAG AND PLAN (and its plate is wide
 *       enough for the words on a 320-wide phone). Lesson 10 keeps
 *       NO USE + NOTIFY: "NO USE AND NOTIFY" does not fit its tile at 320.
 *   A6  Lesson 15, House of Worship: badge A stands clear of badge D.
 *   C4  Lesson 15, Commercial Installation: the table is under the speaker.
 *   F2  Lessons 4, 5 and 8: the drawing is built once (no visible change).
 *   F5  Lesson 1: the faster drawing (applied 2026-12-20, owner answer N9).
 *   also: two stale guide lines, the guide line after B5, a type narrowing.
 *
 * Source is read as text with line endings normalised (Windows checkouts are
 * CRLF). The art files import their neighbours without ".ts", so the pure
 * functions pinned by behaviour are cut out of the source and run here.
 *
 * wording updated 2026-12-24, text audit
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const ROOT = process.cwd();
const SAFETY = 'src/screens/lab/safety';
const read = (rel: string): string => readFileSync(join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n');
const src = (rel: string): string => read(`${SAFETY}/${rel}`);

/** The text from `from` up to (not including) `to`. Both must be there. */
function cut(text: string, from: string, to: string): string {
  const a = text.indexOf(from);
  assert.ok(a >= 0, `not found: ${from}`);
  const b = text.indexOf(to, a + from.length);
  assert.ok(b > a, `not found after it: ${to}`);
  return text.slice(a, b);
}

/** Run a cut of pure TypeScript and hand back the names asked for. */
function run<T>(code: string, names: string[], prelude = ''): T {
  const js = stripTypeScriptTypes(code.replace(/^export /gm, ''));
  return new Function(`${prelude}\n${js}\nreturn { ${names.join(', ')} };`)() as T;
}

// ── C2 ──────────────────────────────────────────────────────────────────────
describe('C2: Lesson 7 holds at THRESHOLD and at OUTSIDE', () => {
  const MODEL = src('art/c_stability/model.ts');
  const { modelHoldWhy } = run<{ modelHoldWhy: (s: { b: number; x: number; condition: string }) => string | null }>(
    cut(MODEL, 'export type ModelPlacement', '/**\n * WHY THE MODEL HOLDS') + cut(MODEL, 'export type HoldWhy', 'export function holdOn'),
    ['modelHoldWhy'],
  );

  it('the one answer every readout reads: condition, threshold, outside, or no hold', () => {
    assert.equal(modelHoldWhy({ b: 0.4, x: 0.1, condition: 'none' }), null);
    assert.equal(modelHoldWhy({ b: 0.4, x: 0.4, condition: 'none' }), 'threshold');
    assert.equal(modelHoldWhy({ b: 0.4, x: -0.4, condition: 'none' }), 'threshold');
    assert.equal(modelHoldWhy({ b: 0.4, x: 0.5, condition: 'none' }), 'outside');
    // widening the base takes the hold away again (the guide's TRY THIS line)
    assert.equal(modelHoldWhy({ b: 0.6, x: 0.5, condition: 'none' }), null);
    // a condition wins the wording, wherever the projection lands
    assert.equal(modelHoldWhy({ b: 0.4, x: 0.5, condition: 'wind' }), 'condition');
    assert.equal(modelHoldWhy({ b: 0.4, x: 0.1, condition: 'unknown_rating' }), 'condition');
  });

  it('the HOLD plate and the hold mark read that answer', () => {
    assert.ok(MODEL.includes('  return s.scene ? HAZARD_SCENES.includes(s.scene) : modelHoldWhy(s) !== null;\n'));
    const SCENE = src('art/c_stability/scene.tsx');
    assert.ok(SCENE.includes("  const why = res.ok ? modelHoldWhy(s) : s.condition !== 'none' ? 'condition' : null;\n"));
    assert.ok(SCENE.includes('        ? { text: `HOLD · ${PLACEMENT_LABEL[why]}`, ink: INK.hold, strong: true }\n'));
    assert.ok(SCENE.includes("        : { text: 'CONDITION: NONE', ink: INK.dim, strong: false };\n"));
  });

  it('STATUS reads HOLD with its reason under it, and — only when nothing holds', () => {
    const PAGE = src('pages/SafetyLesson07Page.tsx');
    const fn = cut(PAGE, 'function statusItem(', '\n}\n');
    assert.ok(fn.includes('  const why = modelHoldWhy(s);\n'));
    assert.ok(fn.includes("  if (!why) return { k: 'STATUS', v: '—'"));
    assert.ok(fn.includes("  const reason = why === 'condition' ? CONDITION_LABEL[r.condition] : PLACEMENT_LABEL[why];\n"));
    assert.ok(fn.includes("  return { k: 'STATUS', v: 'HOLD', sub: reason, tint: '#ff6b5e', vA11y: `Hold: ${reason.toLowerCase()}` };"));
    assert.ok(PAGE.includes('    statusItem(s, r),\n'));
  });

  it('free play at the edge or beyond it gets the red box, headed HOLD (STOP only for an unsafe response)', () => {
    const PAGE = src('pages/SafetyLesson07Page.tsx');
    assert.ok(PAGE.includes("  if (s.scene || stateId || !r.ok || r.placement === 'inside' || s.condition !== 'none') return null;\n"));
    assert.ok(PAGE.includes('  const freeEdge = edgeState(s, result, stateId);\n'));
    assert.ok(PAGE.includes("headOf={(st) => (st.id === 'response_unsafe' ? '⚠ STOP' : '⚠ HOLD')} stopIds={['response_unsafe']}"));
  });

  it('the guide says so, in the words on the screen', () => {
    const G = src('safetyScreenGuidesC.ts');
    assert.ok(G.includes("'With b at 0.4 m: x at 0.1 m reads INSIDE, 0.4 m THRESHOLD, 0.5 m OUTSIDE. At THRESHOLD and at OUTSIDE, STATUS reads HOLD.'"));
    assert.ok(G.includes("'Set b to 0.4 m and OFFSET to 0.5 m: PROJECTION reads OUTSIDE and STATUS reads HOLD. Widen b to 0.6 m: INSIDE again, and STATUS no longer reads HOLD.'"));
  });
});

// ── D1 ──────────────────────────────────────────────────────────────────────
describe('D1: Lessons 2 and 7 need the quick checks AND the guide’s last screen state', () => {
  const PARTS = src('pages/groupCParts.tsx');
  const GOAL = src('pages/simGoal.ts');

  it('the goal is the last step of the lesson’s own guide, and its sentence ends with that step’s DO line', () => {
    assert.ok(GOAL.includes('  return walk.steps[walk.steps.length - 1];\n'));
    assert.ok(GOAL.includes('  return !!rule && ruleEndHolds(rule, state);\n'));
    assert.ok(GOAL.includes("export const SIM_GOAL_LEFT = 'The quick checks are done. One step is left to finish the lesson.';\n"));
    // what is left is said as the step's card would say it now (behaviour pinned in answers1215_CK3)
    assert.ok(GOAL.includes('  return stepLeftLine(SIM_GOAL_LEFT, step, state);\n'));
  });

  it('reaching the state once is kept (changing a control afterwards does not take it back)', () => {
    const fn = cut(PARTS, 'export function useSimGoal(', '\n}\n');
    assert.ok(fn.includes('    if (holds) setReached(true);\n'));
    assert.ok(fn.includes('  return reached || holds;'));
  });

  it('the page is marked done only with both', () => {
    assert.ok(PARTS.includes('export function useSafetyChecks(L: SafetyLessonDef, ctx: PageCtx, goalReached: boolean) {\n'));
    assert.ok(PARTS.includes('    if (allRight && goalReached && !ctx.isDone) ctx.markDone();\n'));
    assert.ok(!PARTS.includes('if (allRight && !ctx.isDone) ctx.markDone();'));
  });

  it('with the checks right and the state not reached, the page says what is left, at 13.5 pt', () => {
    assert.ok(PARTS.includes('        {allRight && goalLeft ? <Text style={styles.goalLeft}>{goalLeft}</Text> : null}\n'));
    assert.ok(PARTS.includes('  goalLeft: { color: colors.amber, fontFamily: fonts.barlowMedium, fontSize: 13.5, lineHeight: 19 },\n'));
  });

  for (const [n, file, anchor] of [
    [2, 'pages/SafetyLesson02Page.tsx', 'sa.02.checks'],
    [7, 'pages/SafetyLesson07Page.tsx', 'sa.07.checks'],
  ] as const) {
    it(`Lesson ${n} is wired to it`, () => {
      const PAGE = src(file);
      assert.ok(PAGE.includes('  const goalReached = useSimGoal(WALK, walkState);\n'));
      assert.ok(PAGE.includes('  const { answers, allRight, pick } = useSafetyChecks(L, ctx, goalReached);\n'));
      assert.ok(PAGE.includes(`anchor="${anchor}" answers={answers} allRight={allRight} onPick={pick} goalLeft={goalReached || ctx.isDone ? null : simGoalLine(WALK, walkState)} />`));
    });
  }
});

// ── B8 and A5 ───────────────────────────────────────────────────────────────
describe('B8: Lesson 3, each tag follows its own card', () => {
  const GEO = src('art/monitorPath/geometry.ts');
  type Right = { start: boolean; verify: boolean; test: boolean; bringUp: boolean };
  type Status = { head: string; meter: number; meterWord: string; tags: Record<string, { text: string; ok: boolean }> };
  const { monitorStatus } = run<{ monitorStatus: (r: Right) => Status }>(cut(GEO, 'export function monitorStatus(', '\n}\n') + '\n}\n', ['monitorStatus']);
  const ALL: Right[] = [];
  for (let i = 0; i < 16; i++) ALL.push({ start: !!(i & 1), verify: !!(i & 2), test: !!(i & 4), bringUp: !!(i & 8) });

  it('the old order counter is gone', () => {
    assert.ok(!GEO.includes('monitorStage'));
    assert.ok(GEO.includes("export const STAGE_CARDS = ['s03_card_start', 's03_card_verify', 's03_card_test_signal', 's03_card_bring_up'] as const;\n"));
  });

  it('ROUTING follows “Verifying the signal” alone; TEST and PERFORMER follow “Before a test signal on stage” alone', () => {
    for (const r of ALL) {
      const s = monitorStatus(r);
      assert.deepEqual(s.tags.routing, r.verify ? { text: 'VERIFIED', ok: true } : { text: 'UNVERIFIED', ok: false });
      assert.deepEqual(s.tags.test, r.test ? { text: 'AUTHORIZED', ok: true } : { text: 'NOT AUTHORIZED', ok: false });
      assert.deepEqual(s.tags.performer, r.test ? { text: 'WARNED', ok: true } : { text: 'NOT WARNED', ok: false });
    }
  });

  it('“Verifying the signal” answered first turns only ROUTING green', () => {
    const s = monitorStatus({ start: false, verify: true, test: false, bringUp: false });
    assert.deepEqual(
      Object.entries(s.tags).filter(([, v]) => v.ok).map(([k]) => k),
      ['routing'],
    );
    assert.equal(s.head, 'STATUS · SETTING UP');
    assert.equal(s.meterWord, 'HIGH');
  });

  it('“Starting condition” sets PATH, LISTENER and the meter', () => {
    const s = monitorStatus({ start: true, verify: false, test: false, bringUp: false });
    assert.deepEqual(s.tags.path, { text: 'MUTED', ok: true });
    assert.deepEqual(s.tags.listener, { text: 'NOT WEARING', ok: true });
    assert.equal(s.meterWord, 'LOW');
    // the earpieces go back in once routing is verified and the performer is warned
    assert.deepEqual(monitorStatus({ start: true, verify: true, test: true, bringUp: false }).tags.listener, { text: 'WEARING', ok: true });
  });

  it('LISTENING needs all four; LIMITER reads CONFIGURED with the three checks right, in every one of the 16 cases', () => {
    for (const r of ALL) {
      const s = monitorStatus(r);
      assert.deepEqual(s.tags.limiter, r.start && r.verify && r.test ? { text: 'CONFIGURED', ok: true } : { text: 'UNKNOWN', ok: false });
      const all = r.start && r.verify && r.test && r.bringUp;
      assert.equal(s.head === 'STATUS · LISTENING', all);
      if (!r.start && !r.verify && !r.test && !r.bringUp) assert.equal(s.head, 'STATUS · AS FOUND');
    }
  });

  it('the guide clears the shown answers when it comes up on Lesson 3; a card right before that still counts', () => {
    const PAGE = src('pages/SafetyCardLessonPage.tsx');
    assert.ok(PAGE.includes('    if (resetOnGuide && walkHost && walkUp && !wasUp.current) {\n      setAnswers((a) => (Object.keys(a).length ? {} : a));\n      setLastCard(null);\n    }\n'));
    assert.ok(PAGE.includes('  const cardsRight = CARDS.every((c) => isRight(answers, c.id, c.correctId) || everRight[c.id] === true);\n'));
    // Lesson 3 is the only page that asks for it
    assert.equal(PAGE.split('\n').filter((l) => l.trim() === 'resetOnGuide').length, 1);
    assert.ok(cut(PAGE, '      resetOnGuide\n', '    />').includes('<MonitorPathFigure'));
  });

  it('the guide text says any order, and which card sets the limiter (the step stays inside its 410-character budget)', () => {
    const G = src('safetyScreenGuidesA.ts');
    assert.ok(G.includes("'“Starting condition” sets PATH, LISTENER and the meter; “Verifying the signal” sets ROUTING; “Before a test signal on stage” sets TEST and PERFORMER.'"));
    // "all three" = the three cards named in the bullet just before it; naming them again is 479 characters, over the budget
    assert.ok(G.includes("'With all three right, in any order, LISTENER reads WEARING again and LIMITER reads CONFIGURED. Get “Bringing the mix up” right too, and STATUS goes from SETTING UP to LISTENING.'"));
    assert.ok(!G.includes('no card sets a limiter'));
    assert.ok(G.includes("'Answer “Verifying the signal” first: only ROUTING turns green. Then answer “Starting condition”: PATH reads MUTED, LISTENER reads NOT WEARING and the meter reads LOW.'"));
    assert.ok(!G.includes('The tags follow your right answers in order'));
  });

  it('the page comment no longer names the removed counter', () => {
    assert.ok(!src('pages/safetyGuides.ts').includes('monitorStage'));
  });
});

describe('A5: Lesson 3, the FEEDBACK FAULT marker is lit, steady, on the spike card', () => {
  it('lit while the spike card is the card in hand, unlit on every other card', () => {
    assert.ok(src('art/monitorPath/geometry.ts').includes("export const SPIKE_CARD = 's03_card_spike';\n"));
    const PAGE = src('pages/SafetyCardLessonPage.tsx');
    assert.ok(PAGE.includes('faultLit={lastCard === SPIKE_CARD} />'));
    const SCENE = src('art/monitorPath/scene.tsx');
    assert.ok(SCENE.includes('      <LampLens b={FAULT} color={SA_INK.stop} on={faultLit} />\n'));
    // steady: the figure has no clock and no animated value
    assert.ok(!/useFrameCallback|useSharedValue|withRepeat|setInterval/.test(SCENE));
    // the legend turns dark on the lit lens, and a screen reader hears the state
    assert.ok(SCENE.includes("l.text === 'FEEDBACK FAULT' ? { ...l, color: FAULT_INK.lit, face: 'bold' as const } : l"));
    assert.ok(SCENE.includes("FEEDBACK FAULT marker ${faultLit ? 'lit' : 'unlit'}."));
  });

  it('the guide says where it is lit', () => {
    assert.ok(src('safetyScreenGuidesA.ts').includes('and a FEEDBACK FAULT marker that is lit only on the card “Unexpected spike in the cue”.'));
  });
});

// ── B9 ──────────────────────────────────────────────────────────────────────
describe('B9: Lesson 11, each studio problem is drawn fixed once its card is right', () => {
  const GEO = src('art/b_ergo/geometry.ts');
  type Label = { x: number; y: number; text: string; fs: number; color: string; align: string; w: number };
  const L = run<{ workLabels: (d: boolean, r: boolean) => Label[]; workWords: (d: boolean, r: boolean) => string; reachEdgeX: (y: number) => number; CONTROLLER_IN: { x: number; y: number; w: number; h: number }; DISPLAY_LOW: { y: number }; DISPLAY_UP: { y: number } }>(
    cut(GEO, 'export const REACH = ', 'export const PHASES') + cut(GEO, '/** Over the raised display', '/** The slot words'),
    ['workLabels', 'workWords', 'reachEdgeX', 'CONTROLLER_IN', 'DISPLAY_LOW', 'DISPLAY_UP'],
    "const SCREEN_BLUE = '#9fd0ff'; const REACH_GREEN = '#7fe0a0';",
  );
  const texts = (d: boolean, r: boolean) => L.workLabels(d, r).map((l) => l.text);

  it('RAISE IT HERE never shows before the low-display card is right', () => {
    assert.deepEqual(texts(false, false), ['DISPLAY', 'MOST-USED CONTROLLER: OUT OF REACH']);
    assert.deepEqual(texts(false, true), ['DISPLAY', 'MOST-USED CONTROLLER: IN REACH']);
    assert.deepEqual(texts(true, false), ['DISPLAY', 'RAISE IT HERE', 'MOST-USED CONTROLLER: OUT OF REACH']);
    assert.deepEqual(texts(true, true), ['DISPLAY', 'RAISE IT HERE', 'MOST-USED CONTROLLER: IN REACH']);
  });

  it('every one of those words is at least 9 pt', () => {
    for (const d of [false, true]) for (const r of [false, true]) for (const l of L.workLabels(d, r)) assert.ok(l.fs >= 9, l.text);
  });

  it('the moved controller is inside the reach area, and the raised display is higher', () => {
    const farTop = L.CONTROLLER_IN.x + L.CONTROLLER_IN.w;
    assert.ok(farTop < L.reachEdgeX(L.CONTROLLER_IN.y), 'far end inside the edge at the top of the case');
    assert.ok(farTop < L.reachEdgeX(L.CONTROLLER_IN.y + L.CONTROLLER_IN.h), 'and at the bottom');
    assert.ok(L.DISPLAY_UP.y < L.DISPLAY_LOW.y);
  });

  it('SC2: with the controller moved in and the display still low, DISPLAY stands clear above the controller', () => {
    const d = L.workLabels(false, true)[0];
    // a 9 pt line is 11 px tall; on a 320-wide phone (k 0.794) that is 13.9 design units
    const bottomAt320 = d.y + 11 / 0.794;
    const faderTop = L.CONTROLLER_IN.y - 2.4;
    assert.ok(bottomAt320 < faderTop, `${bottomAt320} < ${faderTop}`);
    // right-aligned: it ends before the reach area's edge at every height it covers
    assert.equal(d.align, 'right');
    assert.ok(d.x + 4 <= L.reachEdgeX(d.y) && d.x + 4 <= L.reachEdgeX(bottomAt320));
    // the as-found place is unchanged (the picture the lead approved)
    const found = L.workLabels(false, false)[0];
    assert.deepEqual([found.x, found.y], [127, 107]);
  });

  it('a screen reader hears the same state', () => {
    assert.equal(L.workWords(false, false), ' Display: low on the desk. Most-used controller: out of reach.');
    assert.equal(L.workWords(true, true), ' Display: raised. Most-used controller: in reach.');
  });

  it('the page hands each card’s result to the drawing', () => {
    const PAGE = src('pages/BLessonPages.tsx');
    assert.ok(PAGE.includes("      displayFixed={right(answers, 's11_card_display')}\n      reachFixed={right(answers, 's11_card_reach')}\n"));
    const SCENE = src('art/b_ergo/scene.tsx');
    assert.ok(SCENE.includes('  const D = displayFixed ? DISPLAY_UP : DISPLAY_LOW;\n'));
    assert.ok(SCENE.includes('      {reachFixed ? null : <Controller at={CONTROLLER} />}\n'));
    assert.ok(SCENE.includes('          <Controller at={CONTROLLER_IN} />\n'));
  });

  it('the guide describes the drawing as found, and what each right answer changes', () => {
    const G = src('safetyScreenGuidesB.ts');
    assert.ok(G.includes("'Left: the WORKSTATION · SIDE VIEW with the CHAIR, the DISPLAY low on the desk, the KEYBOARD + MOUSE, the REACH AREA, the MOST-USED CONTROLLER: OUT OF REACH and a FOOT SUPPORT.'"));
    assert.ok(G.includes("'Answer “Studio: the low display” correctly and the DISPLAY is drawn raised, under RAISE IT HERE. Answer “Studio: the long reach” correctly and the controller is drawn inside the REACH AREA: IN REACH.'"));
    assert.ok(!G.includes('RAISE IT HERE dashed above it'));
  });
});

// ── A4 ──────────────────────────────────────────────────────────────────────
describe('A4: Lesson 9 reads TAG AND PLAN; Lesson 10 keeps NO USE + NOTIFY (fit check)', () => {
  const GEO9 = src('art/b_scenes/geometry.ts');

  it('the paper tag’s words', () => {
    assert.ok(GEO9.includes("text: s.tag === 'present' ? 'TAG AND PLAN' : 'NO RECORD'"));
    assert.ok(!GEO9.includes('TAG ✓ PLAN ✓'));
    assert.ok(src('safetyScreenGuidesB.ts').includes("'A paperwork tag reads TAG AND PLAN or NO RECORD; a dashed orange area is a keep-out zone. The KEY in the frame names every mark.'"));
  });

  it('SC2: the green plate holds the words on a 320-wide phone (55.5 pt of words at the 9 pt floor)', () => {
    const { TAG, TAG_W, PANEL } = run<{ TAG: { dx: number; w: number }; TAG_W: { present: number; missing: number }; PANEL: { w: number } }>(
      cut(GEO9, 'export const PANEL = ', 'export const CUE_ORANGE') + cut(GEO9, 'export const TAG = ', 'export const CUE_DY'),
      ['TAG', 'TAG_W', 'PANEL'],
    );
    const K320 = 0.789; // measured on screen: a 114-unit panel is 90 px wide at 320
    assert.ok(TAG_W.present * K320 >= 55.5 + 2, `${TAG_W.present * K320} px plate`);
    assert.ok(TAG.dx + TAG_W.present <= PANEL.w - TAG.dx, 'the plate stays inside its panel, with the same margin on the right');
    // NO RECORD (44.6 pt) keeps the plate it had
    assert.equal(TAG_W.missing, 62);
    assert.equal(TAG_W.missing * K320 >= 44.6 + 2, true);
    const SCENE = src('art/b_scenes/scene.tsx');
    assert.ok(SCENE.includes('<PaperTag x={TAG.dx} y={TAG.dy} w={TAG_W.present} h={TAG.h} fill={GO_GREEN} edge="#1d6b36" />'));
    assert.ok(GEO9.includes('w: TAG_W.present + 4, h: TAG.h + 4 } as const;'), 'the guide’s highlight follows the wider plate');
    assert.ok(GEO9.includes("align: 'center' as const, w: TAG_W[s.tag] }]"));
  });

  it('Lesson 10: NO USE AND NOTIFY (75.8 pt) is wider than a tile at 320 (68 pt), so the tag is unchanged', () => {
    const GEO10 = src('art/b_items/geometry.ts');
    assert.ok(GEO10.includes("  remove: { word: 'NO USE + NOTIFY', color: '#ff9a3c' },\n"));
    const m = /export const TILE = \{ w: (\d+), h: \d+ \} as const;\nexport const COLS = \[(\d+), (\d+),/.exec(GEO10);
    assert.ok(m);
    const [tileW, pitch] = [Number(m[1]), Number(m[3]) - Number(m[2])];
    const K320 = 0.794; // a 360-unit drawing is 286 px wide at 320
    assert.ok(64.2 < tileW * K320, 'NO USE + NOTIFY fits its tile at 320');
    assert.ok(75.8 > tileW * K320, 'NO USE AND NOTIFY does not');
    assert.ok(75.8 > pitch * K320, 'and the tags of neighbouring tiles 2, 3 and 4 would run into each other');
    // a screen reader already hears "and"
    assert.ok(GEO10.includes("RESPONSE[it.response].word.replace(' + ', ' and ')"));
    assert.ok(src('safetyScreenGuidesB.ts').includes('and the RESPONSE TAGS: ROUTINE USE, NO USE + NOTIFY and EMERGENCY.'));
  });
});

// ── A6 and C4 ───────────────────────────────────────────────────────────────
describe('A6 and C4: the two site plans', () => {
  it('A6: House of Worship, the briefing’s badge (A) stands at y 0.25, clear of the cable channel’s badge (D)', () => {
    const ENV = read(`${SAFETY}/data/environments.ts`);
    const worship = cut(ENV, "    id: 'worship',", "    id: 'corporate',");
    const briefing = cut(worship, "        id: 'no_briefing',", '\n      },');
    assert.ok(briefing.includes('        at: { x: 0.14, y: 0.25 },'));
  });

  it('C4: Commercial Installation, the meeting room table lies under the ceiling speaker', () => {
    const GEO = src('art/d_scene/geometry.ts');
    const m = /export const ROOM_TABLE = \{ dx: (\d+), dy: (\d+), w: (\d+), h: (\d+) \} as const;/.exec(GEO);
    assert.ok(m);
    const [dx, dy, w, h] = m.slice(1).map(Number);
    // the commercial plan's meeting room and its ceiling speaker, as drawn (design units)
    const site = cut(GEO, '  install: {', '\n  },\n');
    const room = /\n      room\((\d+), (\d+), \d+, \d+\),\n/.exec(site);
    const spk = /\{ kind: 'rect', x: (\d+), y: (\d+), w: (\d+), h: (\d+), [^}]*obj: 'ceilspk' \}/.exec(site);
    assert.ok(room && spk, 'the room and the speaker that hangs in it');
    const table = { x0: Number(room[1]) + dx, x1: Number(room[1]) + dx + w, y0: Number(room[2]) + dy, y1: Number(room[2]) + dy + h };
    const speaker = { x0: Number(spk[1]), x1: Number(spk[1]) + Number(spk[3]), y0: Number(spk[2]), y1: Number(spk[2]) + Number(spk[4]) };
    // the whole speaker is over the table (it used to stand clear, to the table's right)
    assert.ok(table.x0 <= speaker.x0 && speaker.x1 <= table.x1 && table.y0 <= speaker.y0 && speaker.y1 <= table.y1, `table ${JSON.stringify(table)} under speaker ${JSON.stringify(speaker)}`);
    const SCENE = src('art/d_scene/scene.tsx');
    assert.ok(SCENE.includes('          <Body x={b.x + ROOM_TABLE.dx} y={b.y + ROOM_TABLE.dy} w={ROOM_TABLE.w} h={ROOM_TABLE.h} r={8} ramp={WOOD} />\n'));
  });
});

// ── F2 and F5 ───────────────────────────────────────────────────────────────
describe('F2: the drawings of Lessons 4, 5 and 8 are built once', () => {
  for (const [file, name] of [
    ['art/loadIn/scene.tsx', 'LoadInFigure'],
    ['art/dockRoute/scene.tsx', 'DockRouteFigure'],
  ] as const) {
    it(`${name}: one element for the picture, and a figure that skips a redraw when nothing it shows changed`, () => {
      const SCENE = src(file);
      assert.ok(SCENE.includes('const DRAWING = <Drawing />;\nconst drawScene = () => DRAWING;\n'));
      assert.ok(SCENE.includes(`export const ${name} = memo(function ${name}(`));
      assert.ok(SCENE.includes('      draw={drawScene}\n'));
      assert.ok(!SCENE.includes('draw={() => <Drawing'));
    });
  }

  it('PpePanelsFigure: the scene is still one element; it redraws only when a panel’s card is answered right (owner answer R7, 2026-12-20)', () => {
    const SCENE = src('art/ppePanels/scene.tsx');
    assert.ok(SCENE.includes('const DRAWING = <Drawing />;\n'));
    assert.ok(SCENE.includes('export const PpePanelsFigure = memo(function PpePanelsFigure('));
    assert.ok(SCENE.includes('      draw={drawScene}\n'));
    assert.match(SCENE, /const drawScene = useCallback\([\s\S]{0,160}\{DRAWING\}\s*<Answered right=\{right\} \/>[\s\S]{0,60}\[right\],/);
    assert.match(SCENE, /right: PanelsRight \}/, 'one short string, so memo can compare it');
  });

  it('the page hands Lesson 5 its card titles as one constant, so the skip really happens', () => {
    const PAGE = src('pages/SafetyCardLessonPage.tsx');
    assert.ok(/const L05_TITLES\b/.test(PAGE));
    assert.ok(PAGE.includes('cardTitles={L05_TITLES}'));
  });
});

describe('F5: Lesson 1’s room draws the faster way (owner answer N9, 2026-12-20: apply the trial)', () => {
  it('its seat rows and its aisle use the fast drawing; no other lesson’s do', () => {
    const room = read(`${SAFETY}/art/rehearsalRoom/scene.tsx`);
    assert.match(room, /<SeatRow key=\{i\} b=\{s\} fast \/>/);
    assert.match(room, /<AisleRunner b=\{AISLE\} fast \/>/);
    for (const f of ['b_theater', 'd_scene', 'venuePlan']) assert.doesNotMatch(read(`${SAFETY}/art/${f}/scene.tsx`), /<(?:SeatRow|AisleRunner)[^>]* fast/, f);
  });
});

// ── guide lines and the type narrowing ──────────────────────────────────────
describe('the guide lines that went stale, and one narrowed read', () => {
  it('Lesson 13: the stale line about items marked not applicable', () => {
    const G = src('safetyScreenGuidesB.ts');
    assert.ok(G.includes("'An item that seems not to apply, or that no one can confirm, does not mean there is no hazard.'"));
    assert.ok(!G.includes('An item marked not applicable or unknown'));
  });

  it('the final test: every other hazard is handled as well (B3), and no "rationale" after B5', () => {
    const G = src('safetyScreenGuidesD.ts');
    assert.ok(G.includes("'The final inspection needs every critical hazard addressed, every other hazard handled as well, and no unsafe action on a normal item.'"));
    assert.ok(!G.includes('most of the others'));
    assert.ok(G.includes("'If you get a critical decision wrong, the attempt does not pass. TO REVIEW then shows your answer, why it was wrong and the lesson that teaches it.'"));
    assert.ok(!/the rationale/.test(G));
  });

  it('Lesson 2: the over-100% box reads `partial` only from a counted day', () => {
    const PAGE = src('pages/SafetyLesson02Page.tsx');
    assert.ok(PAGE.includes('            alert: dose.ok && dose.partial\n              ? `The measured segments alone exceed the recommended daily dose (${overWord}). Lower the level, shorten the time, or both.`\n              : `Recommended daily dose exceeded (${overWord}). Lower the level, shorten the time, or both.`,\n'));
    assert.ok(!PAGE.includes('alert: dose.partial'));
    assert.ok(!/dose as |as DoseOk|as any/.test(PAGE), 'narrowed, not cast');
  });
});
