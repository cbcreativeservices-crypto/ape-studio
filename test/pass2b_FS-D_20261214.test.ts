/**
 * Pro Audio Safety Lab — pins for "pass 2 again" (night of 2026-12-14 / 15),
 * fixer FS-D: Lesson 15 (Safety Inspector), the eight sites and the final
 * test. Findings: PASS2B_S2-D and PASS2B_X2.
 *
 *   S2-D-001   the DECISIONS legend explains all four decisions, and the
 *              feedback line cannot be read as a verdict ("… is “Correct”.");
 *   S2-D-003   "Inspected, but nothing was recorded for it." (the only way
 *              that reason arises: opened, never recorded);
 *   S2-D-004   the drawing's KEY uses the legend's status words;
 *   S2-D-006   the guide's last DO is true with or without a finished debrief;
 *   S2-D-007   the picture tour runs top to bottom (THE BRIEF after THE DECISIONS);
 *   S2-D-009   Outdoor Festival: the delay tower stands out at front-of-house
 *              depth, its badge with it;
 *   S2-D-010   Recording Studio and House of Worship: the cable channel lies
 *              along the wall the words name, its badge with it; Touring: the
 *              words say where the lane is drawn;
 *   S2-D-012   final test, Part 1: one full stop in a scored choice's spoken label;
 *   X2-005     curly quotes on every learner line of Lesson 15 and the sites;
 *   X2-010     the "no plan word under a badge" test measures with the font's
 *              own advances.
 *
 * Not pinned (ruled HOLD): S2-D-002, -005, -008, -011, -014.
 * wording updated 2026-12-24, text audit
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = process.cwd();
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
/** Source with comments stripped: a name in a comment proves nothing. */
const code = (p: string) =>
  read(p)
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('.') && !/\.[cm]?[jt]sx?$/.test(specifier)) {
      const candidate = new URL(specifier + '.ts', context.parentURL);
      if (existsSync(fileURLToPath(candidate))) return { url: candidate.href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const S = '../src/screens/lab/safety/';
const SP = 'src/screens/lab/safety/';
const I = await import(`${S}engine/inspection.ts`);
const { ENVIRONMENTS, INSPECT_VARIANTS, ASSESSMENT } = await import(`${S}data/index.ts`);
const { SAFETY_LESSON_15: L15 } = await import(`${S}data/lesson15.ts`);
const { SAFETY_WALKS } = await import(`${S}pages/safetyGuides.ts`);
const PLAN = await import(`${S}art/d_scene/geometry.ts`);
const { spotRects, BADGE, SPOT } = await import(`${S}art/d_scene/spots.ts`);
const { oswaldWidth, OSWALD_TABLE_CHARS } = await import('../src/screens/lab/grounding/art/sharedB/textWidth.ts');
const { WALK_BUDGET } = await import('../src/features/lab/walkthrough/types.ts');

type Pt = { x: number; y: number };
type Control = { id: string; valid: boolean; unsafe?: true };
type Obj = { id: string; label: string; observe: string; hazard: boolean; decision: string; exposed?: string[]; severity?: string; controls: Control[]; at: Pt };
type Env = { id: string; objects: Obj[] };
type Rect = { kind: 'rect'; x: number; y: number; w: number; h: number; obj?: string };
type Line = { kind: 'line'; d: string; obj?: string };
type Label = { x: number; y: number; text: string; w?: number; fs?: number; align?: 'left' | 'center' | 'right'; face?: string };
type Box = { x0: number; y0: number; x1: number; y1: number };

const PAGE15 = `${SP}pages/SafetyInspectorPage.tsx`;
const PAGE18 = `${SP}pages/SafetyAssessmentPage.tsx`;
const WORKBENCH = `${SP}pages/InspectorWorkbench.tsx`;
const L15_SRC = `${SP}data/lesson15.ts`;
const ENV_SRC = `${SP}data/environments.ts`;
const GEO_SRC = `${SP}art/d_scene/geometry.ts`;

const env = (id: string): Env => (ENVIRONMENTS as Env[]).find((e) => e.id === id)!;
const obj = (e: string, id: string): Obj => env(e).objects.find((o) => o.id === id)!;
/** A site's objects in letter order (A, B, C…): the engine's reading order, top to bottom then left to right. */
const letters = (e: string): string[] => (I.inspectionObjects(env(e)) as Obj[]).map((o) => o.id);
const shapes = (e: string): (Rect | Line)[] => PLAN.SCENES[e].shapes;
const rect = (e: string, o: string): Rect => shapes(e).find((s) => s.kind === 'rect' && s.obj === o) as Rect;
const line = (e: string, o: string): Line => shapes(e).find((s) => s.kind === 'line' && s.obj === o) as Line;
/** The shell's floor, inside its 4-unit wall band (art/sharedA/objects Room, wall={4}). */
const floor = (e: string): Box => {
  const s = rect(e, 'shell');
  return { x0: s.x + 4, y0: s.y + 4, x1: s.x + s.w - 4, y1: s.y + s.h - 4 };
};
/** A cable channel is drawn as a 7-unit tray centered on its line (art/d_scene/scene.tsx, case 'channel'). */
const TRAY_HALF = 3.5;
const apart = (a: Box, b: Box) => a.x0 >= b.x1 || b.x0 >= a.x1 || a.y0 >= b.y1 || b.y0 >= a.y1;
const boxOf = (r: Rect): Box => ({ x0: r.x, y0: r.y, x1: r.x + r.w, y1: r.y + r.h });
/** Figure scale at 320 / 360 / 375 / 430 wide, as test/pass1b_SR1 takes it. */
const KS = [0.79, 0.91, 0.95, 1.1];
/** The letters' box on the plan, in design units, at scale k (pages/DecisionCards FigLabels). */
const ink = (l: Label, k: number): Box => {
  const fs = Math.max(9, (l.fs ?? 10) * k);
  const tw = oswaldWidth(l.text, fs, 0.4) / k;
  const a = l.align ?? 'left';
  const x0 = a === 'left' ? l.x : a === 'right' ? l.x - tw : l.x - tw / 2;
  return { x0, x1: x0 + tw, y0: l.y, y1: l.y + (fs * 1.22) / k };
};
/** A 26 pt badge, in design units at scale k. */
const badge = (p: Pt, k: number): Box => ({ x0: p.x - BADGE / 2 / k, x1: p.x + BADGE / 2 / k, y0: p.y - BADGE / 2 / k, y1: p.y + BADGE / 2 / k });
/** Every site and final-inspection variant that holds `objectId`, laid out as the scene lays it out on a `screenW` phone. */
const layouts = (envId: string, screenW: number) => {
  const k = Math.min(1.6, (screenW - 32) / PLAN.BOX.w);
  const sets: { name: string; objs: Obj[] }[] = [
    { name: envId, objs: I.inspectionObjects(env(envId)) },
    ...(INSPECT_VARIANTS as { id: string; env: string; objectIds: readonly string[] }[]).filter((v) => v.env === envId).map((v) => ({ name: v.id, objs: I.inspectionObjects(env(envId), v.objectIds) })),
  ];
  return sets.map((s) => {
    const pts = s.objs.map((o) => {
      const p = PLAN.objectPoint(o.at);
      return { x: p.x * k, y: p.y * k };
    });
    return { name: s.name, ids: s.objs.map((o) => o.id), pts, areas: spotRects(pts, { w: PLAN.BOX.w * k, h: PLAN.BOX.h * k }) as { left: number; top: number; width: number; height: number }[] };
  });
};

describe('S2-D-001 · the four decisions are explained, and the feedback line is not a verdict', () => {
  it('the DECISIONS legend says what each of the four means, in the order of the tags', () => {
    const p = code(PAGE15);
    assert.ok(
      p.includes(
        '<Text style={styles.small}>Proceed means carry on with things as they are. Correct means have it fixed now, by the right person, then carry on. Hold stops that work until the hazard is controlled or confirmed. Emergency means protect people and get help now.</Text>',
      ),
    );
    assert.ok(!p.includes('<Text style={styles.small}>Hold stops that work'), 'the legend that explained only Hold and Emergency');
    assert.ok(p.includes("export const DECISION_TAGS = ['Proceed', 'Correct', 'Hold', 'Emergency'] as const;"));
    assert.deepEqual(Object.values(I.DECISION_WORDS), ['Proceed', 'Correct', 'Hold', 'Emergency'], 'the sheet offers the same four');
  });
  it('the scene line names the fitting decision in quotes, after "Of the four decisions"', () => {
    assert.equal(
      I.sceneFactsLine({ hazard: true, exposed: ['performer', 'crew'], severity: 'serious', decision: 'correct' }),
      'In this scene, performers and crew could be harmed. The severity is serious. Of the four decisions, the one that fits here is “Correct”.',
    );
    assert.equal(I.DECISION_ORDER.length, 4, '"the four decisions" is the number on the sheet');
    let n = 0;
    for (const e of ENVIRONMENTS as Env[]) {
      for (const o of e.objects) {
        const l: string | undefined = I.sceneFactsLine(o);
        if (!l) continue;
        n++;
        assert.ok(l.endsWith(`. Of the four decisions, the one that fits here is “${I.DECISION_WORDS[o.decision]}”.`), `${e.id}/${o.id}`);
        assert.doesNotMatch(l, /The decision that fits|: (Proceed|Correct|Hold|Emergency)\.$/, `${e.id}/${o.id}: reads as a verdict`);
      }
    }
    assert.ok(n >= 40, 'every hazard on every site gets the line');
  });
});

describe('S2-D-003 · an object that was opened and never recorded', () => {
  it('the reason says nothing was recorded', () => {
    assert.equal(I.MISS_WORDS.not_classified, 'Inspected, but nothing was recorded for it.');
    assert.ok(!read(`${SP}engine/inspection.ts`).includes('Inspected, but not classified.'));
  });
  it('that reason is what an opened, unrecorded hazard scores; a recorded one never gets it', () => {
    for (const e of ENVIRONMENTS as Env[]) {
      for (const o of e.objects.filter((x) => x.hazard)) {
        assert.equal(I.evaluateObject(o, { inspected: true }).reason, 'not_classified', `${e.id}/${o.id}`);
        for (const classification of ['hazard', 'normal'] as const) {
          assert.notEqual(I.evaluateObject(o, { inspected: true, classification, controls: [], decision: 'hold' }).reason, 'not_classified', `${e.id}/${o.id}`);
        }
      }
    }
    // the page scores an opened, unrecorded object as "inspected" and nothing else
    assert.ok(code(WORKBENCH).includes('recorded[o.id] ? records[o.id] : records[o.id]?.inspected ? { inspected: true } : undefined'));
  });
});

describe('S2-D-004 · the KEY of Lesson 15’s drawing uses the legend’s status words', () => {
  it('held / hazard addressed in this exercise, as the engine prints them', () => {
    const key: string[] = L15.figure.key;
    assert.ok(key.includes(`Status: ${I.SIM_WORDS.addressed.toLowerCase()}`));
    assert.ok(key.includes(`Status: ${I.SIM_WORDS.pending.toLowerCase().replace(':', ',')}`));
    assert.ok(key.includes('Status: hazard addressed in this exercise') && key.includes('Status: held, pending qualified confirmation'));
    const src = read(L15_SRC);
    assert.ok(!src.includes("'Status: addressed in the simulation'"));
    assert.ok(!src.includes("'Status: pending qualified confirmation'"));
    assert.equal(key.length, 8, 'no key line was added or lost');
  });
});

describe('S2-D-006 · the guide’s last step', () => {
  it('its DO is true whether the site shows the placeholder or a finished debrief', () => {
    const last = L15.walkthrough[L15.walkthrough.length - 1];
    assert.equal(last.id, 'read_debrief');
    assert.equal(last.do, 'Look below the site’s list of objects: the debrief appears there.');
    assert.equal(last.anchor, 'sa.15.debrief');
    assert.ok(last.do.length <= WALK_BUDGET.do);
    assert.ok(!read(L15_SRC).includes('Read the line that says where the debrief will appear.'));
    const built = SAFETY_WALKS[15].steps.find((s: { id: string }) => s.id.endsWith('.read_debrief'));
    assert.equal(built.do, last.do, 'the guide on the page shows the same DO');
  });
  it('the debrief is the last part of an open site, under FINISH', () => {
    const w = code(WORKBENCH);
    const finish = w.indexOf("'FINISH AND SEE THE DEBRIEF'");
    const debrief = w.indexOf('<Anchored id={anchors.debrief}>');
    assert.ok(finish > 0 && debrief > finish);
    assert.ok(code(PAGE15).includes("debrief: 'sa.15.debrief'"));
  });
});

describe('S2-D-007 · the picture tour runs down the page', () => {
  it('THE BRIEF comes after STATUS TAGS and THE DECISIONS', () => {
    assert.deepEqual(L15.tour.map((t: { id: string }) => t.id), ['t_workflow', 't_key', 't_status', 't_decision', 't_brief', 't_checks']);
    assert.deepEqual(L15.introduces, ['workflow', 'key', 'status', 'decision', 'brief', 'sites', 'debrief']);
    const built: string[] = SAFETY_WALKS[15].tour.map((t: { id: string }) => t.id.replace(/^.*\./, ''));
    assert.deepEqual(built.filter((id) => id !== 't_checks'), ['t_workflow', 't_key', 't_status', 't_decision', 't_brief']);
  });
  it('that is the order the page draws them in', () => {
    const p = code(PAGE15);
    const at = (anchor: string) => p.indexOf(`<WalkAnchor id="${anchor}"`);
    const order = L15.tour.filter((t: { id: string }) => !['t_workflow', 't_key', 't_checks'].includes(t.id)).map((t: { anchor: string }) => at(t.anchor));
    assert.ok(order.every((n: number) => n > 0));
    assert.deepEqual(order, [...order].sort((a, b) => a - b), 'status, decision, brief: each lower on the page than the one before');
    // the drawing and its key are the frame's figure, above everything in TRY IT
    assert.ok(p.indexOf('figure={<WorkflowFigure') > 0 && p.indexOf('figure={<WorkflowFigure') < order[0]);
  });
});

describe('S2-D-009 · Outdoor Festival: the delay tower', () => {
  const tower = rect('festival', 'tower');
  const stage = rect('festival', 'roofstage');
  const foh = rect('festival', 'foh');
  const o = obj('festival', 'temp_structure');
  const p: Pt = PLAN.objectPoint(o.at);

  it('stands out in the crowd area at front-of-house depth, not beside the stage', () => {
    assert.deepEqual([tower.x, tower.y, tower.w, tower.h], [316, 24, 16, 32]);
    assert.ok(tower.y + tower.h <= stage.y - 30, 'the whole tower is well out from the stage’s front edge');
    assert.ok(tower.y < foh.y + foh.h && tower.y + tower.h > foh.y, 'level with front of house');
    assert.ok(!read(GEO_SRC).includes("x: 316, y: 80, w: 16, h: 32"));
    const f = floor('festival');
    assert.ok(tower.x >= f.x0 && tower.y >= f.y0 && tower.x + tower.w <= f.x1 && tower.y + tower.h <= f.y1, 'inside the site');
  });
  it('its badge moved with it and is still C (letters follow reading order, top to bottom)', () => {
    assert.deepEqual(o.at, { x: 0.84, y: 0.14 }); // the lead moved it left of the tower (0.86 hid most of the tower behind its own badge)
    assert.deepEqual(letters('festival'), ['wind', 'thunder', 'temp_structure', 'unsafe_shelter', 'shelter_building', 'wet_power', 'heat', 'water_station']);
    assert.ok(p.y > tower.y && p.y < tower.y + tower.h, 'beside the tower, within its height');
    assert.ok(tower.x - p.x > 16 && tower.x - p.x < 24, 'just to its left, and its centre more than half a badge away so the tower shows');
  });
  it('the tower and the badge clear every other shape, word and badge at 320, 360, 375 and 430 wide', () => {
    for (const s of shapes('festival')) {
      if (s.kind !== 'rect' || s.obj === 'shell' || s.obj === 'tower') continue;
      assert.ok(apart(boxOf(tower), boxOf(s)), `tower / ${s.obj}`);
    }
    for (const k of KS) {
      const b = badge(p, k);
      for (const l of PLAN.SCENES.festival.labels as Label[]) {
        assert.ok(apart(boxOf(tower), ink(l, k)), `tower / "${l.text}" at ${k}`);
        assert.ok(apart(b, ink(l, k)), `badge / "${l.text}" at ${k}`);
      }
      for (const other of env('festival').objects) {
        if (other.id === o.id) continue;
        assert.ok(apart(b, badge(PLAN.objectPoint(other.at), k)), `badge / badge of ${other.id} at ${k}`);
        assert.ok(apart(boxOf(tower), badge(PLAN.objectPoint(other.at), k)), `tower / badge of ${other.id} at ${k}`);
      }
      for (const s of shapes('festival')) {
        if (s.kind !== 'rect' || s.obj === 'shell' || s.obj === 'tower') continue;
        assert.ok(apart(b, boxOf(s)), `badge / ${s.obj} at ${k}`);
      }
    }
  });
  it('every touch area on the festival plan is a whole 44 pt square at every width', () => {
    for (const w of [320, 360, 375, 390, 430, 768]) for (const s of layouts('festival', w)) s.areas.forEach((a, i) => assert.ok(a.width >= SPOT - 1e-6 && a.height >= SPOT - 1e-6, `${w} ${s.name} ${s.ids[i]}`));
  });
});

describe('S2-D-010 · the cable channels are where the words put them', () => {
  it('Recording Studio: the channel lies along the base of the bottom wall', () => {
    const ch = line('studio', 'channel');
    assert.equal(ch.d, 'M18 248 H176');
    const f = floor('studio');
    assert.ok(248 + TRAY_HALF <= f.y1, 'the tray is on the floor, not on the wall band');
    assert.ok(f.y1 - (248 + TRAY_HALF) <= 1, 'and against the wall');
    assert.equal(18, f.x0, 'it starts at the left wall');
    assert.ok(!read(GEO_SRC).includes('M18 222 H176'));
    assert.match(obj('studio', 'routed_cable').observe, /in a closed cable channel along the base of the wall/);
    const tray: Box = { x0: 18, x1: 176, y0: 248 - TRAY_HALF, y1: 248 + TRAY_HALF };
    for (const s of shapes('studio')) if (s.kind === 'rect' && s.obj !== 'shell') assert.ok(apart(tray, boxOf(s)), `channel / ${s.obj}`);
    for (const k of KS) for (const l of PLAN.SCENES.studio.labels as Label[]) assert.ok(apart(tray, ink(l, k)), `channel / "${l.text}" at ${k}`);
  });
  it('Recording Studio: its badge (still I, the last letter) sits just above it, clear of every word and other badge', () => {
    const o = obj('studio', 'routed_cable');
    assert.deepEqual(o.at, { x: 0.14, y: 0.88 });
    assert.deepEqual(letters('studio'), ['hot_cue', 'monitor_stack', 'class2_supply', 'earplugs', 'posture', 'booth_door_cable', 'exit_cases', 'damaged_lead', 'routed_cable']);
    const p: Pt = PLAN.objectPoint(o.at);
    assert.ok(p.x > 18 && p.x < 176, 'over the channel’s run');
    assert.ok(248 - p.y >= 13 && 248 - p.y <= 20, `${(248 - p.y).toFixed(1)} units above the line (it was 15.9)`);
    for (const k of KS) {
      const b = badge(p, k);
      assert.ok(b.y1 <= PLAN.BOX.h && b.x0 >= 0);
      for (const l of PLAN.SCENES.studio.labels as Label[]) assert.ok(apart(b, ink(l, k)), `badge / "${l.text}" at ${k}`);
      for (const other of env('studio').objects) if (other.id !== o.id) assert.ok(apart(b, badge(PLAN.objectPoint(other.at), k)), `badge / badge of ${other.id} at ${k}`);
      for (const s of shapes('studio')) if (s.kind === 'rect' && s.obj !== 'shell') assert.ok(apart(b, boxOf(s)), `badge / ${s.obj} at ${k}`);
    }
    for (const w of [320, 360, 375, 390, 430, 768]) for (const s of layouts('studio', w)) s.areas.forEach((a, i) => assert.ok(a.width >= SPOT - 1e-6 && a.height >= SPOT - 1e-6, `${w} ${s.name} ${s.ids[i]}`));
  });
  it('House of Worship: the channel lies along the left side wall', () => {
    const ch = line('worship', 'channel');
    assert.equal(ch.d, 'M22 96 V176');
    const f = floor('worship');
    assert.ok(22 - TRAY_HALF >= f.x0, 'the tray is on the floor, not on the wall band');
    assert.ok(22 - TRAY_HALF - f.x0 <= 1, 'and against the wall');
    assert.ok(!read(GEO_SRC).includes('M84 96 V176'));
    assert.match(obj('worship', 'cable_pathway').observe, /in a fixed, low cable channel along the side wall/);
    const tray: Box = { x0: 22 - TRAY_HALF, x1: 22 + TRAY_HALF, y0: 96, y1: 176 };
    // it ends at the storage room's wall (y 176), as it did before; it crosses nothing
    for (const s of shapes('worship')) if (s.kind === 'rect' && s.obj !== 'shell') assert.ok(apart(tray, boxOf(s)), `channel / ${s.obj}`);
    for (const k of KS) {
      for (const l of PLAN.SCENES.worship.labels as Label[]) assert.ok(apart(tray, ink(l, k)), `channel / "${l.text}" at ${k}`);
      for (const other of env('worship').objects) if (other.id !== 'cable_pathway') assert.ok(apart(tray, badge(PLAN.objectPoint(other.at), k)), `channel / badge of ${other.id} at ${k}`);
    }
  });
  it('House of Worship: its badge sits beside it, clear of every word, shape and other badge; it is now D (it was E: it stands higher on the plan)', () => {
    const o = obj('worship', 'cable_pathway');
    assert.deepEqual(o.at, { x: 0.09, y: 0.43 });
    // letters follow reading order: the channel's badge now comes before the children's-area speaker (they swapped D and E)
    assert.deepEqual(letters('worship'), ['no_briefing', 'lectern_tingle', 'chained_exit', 'cable_pathway', 'children_speaker', 'coffee_desk', 'solo_sub', 'dolly_stored', 'aisle_cable']);
    const p: Pt = PLAN.objectPoint(o.at);
    assert.ok(p.y > 96 && p.y < 176, 'beside the channel’s run');
    assert.ok(p.x - 22 >= 13 && p.x - 22 <= 20, `${(p.x - 22).toFixed(1)} units to the right of the line`);
    for (const k of KS) {
      const b = badge(p, k);
      for (const l of PLAN.SCENES.worship.labels as Label[]) assert.ok(apart(b, ink(l, k)), `badge / "${l.text}" at ${k}`);
      for (const other of env('worship').objects) if (other.id !== o.id) assert.ok(apart(b, badge(PLAN.objectPoint(other.at), k)), `badge / badge of ${other.id} at ${k}`);
      for (const s of shapes('worship')) if (s.kind === 'rect' && s.obj !== 'shell') assert.ok(apart(b, boxOf(s)), `badge / ${s.obj} at ${k}`);
    }
  });
  it('House of Worship: no touch area lost size, and the channel’s badge has a whole 44 pt area even at 320 wide', () => {
    const holds = (a: { left: number; top: number; width: number; height: number }, q: Pt) =>
      a.left <= q.x - BADGE / 2 + 1e-6 && a.top <= q.y - BADGE / 2 + 1e-6 && a.left + a.width >= q.x + BADGE / 2 - 1e-6 && a.top + a.height >= q.y + BADGE / 2 - 1e-6;
    for (const w of [360, 375, 390, 430, 768]) {
      for (const s of layouts('worship', w)) s.areas.forEach((a, i) => assert.ok(a.width >= SPOT - 1e-6 && a.height >= SPOT - 1e-6 && holds(a, s.pts[i]), `${w} ${s.name} ${s.ids[i]}: ${a.width.toFixed(1)} × ${a.height.toFixed(1)}`));
    }
    for (const s of layouts('worship', 320)) {
      s.areas.forEach((a, i) => {
        // at 320 it was 38.5 pt wide (held in test/safetyAuditFixes_20261214 as NARROW); every area is whole now
        assert.ok(a.width >= SPOT - 1e-6 && a.height >= SPOT - 1e-6, `320 ${s.name} ${s.ids[i]}: ${a.width.toFixed(1)} × ${a.height.toFixed(1)}`);
        // the two badges still held for the owner (A6) are the only ones not wholly inside their own area
        if (!holds(a, s.pts[i])) assert.ok(['solo_sub', 'dolly_stored'].includes(s.ids[i]), `320 ${s.name} ${s.ids[i]}`);
      });
    }
  });
  it('Touring: the words say where the lane is drawn', () => {
    const o = obj('touring', 'ped_lane');
    assert.ok(o.observe.startsWith('A painted pedestrian lane with barriers runs across the floor to the dock, separate from the lift-truck lane.'));
    assert.ok(!read(ENV_SRC).includes('runs from the stage door to the dock'));
    // the walk lane (key line 1) starts far from the stage door and ends at the dock edge
    const lane = shapes('touring').find((s) => s.kind === 'rect' && (s as Rect & { key?: number }).key === 1) as Rect;
    const door = /^M(\d+) /.exec(line('touring', 'exit').d)!;
    const dock = /^M(\d+) /.exec(line('touring', 'dock').d)!;
    assert.ok(lane.x - Number(door[1]) > 100, 'it does not start at the stage door');
    assert.ok(Number(dock[1]) - (lane.x + lane.w) <= 15, 'it ends at the dock edge');
  });
});

describe('S2-D-012 · final test, Part 1: a scored choice is spoken with one full stop', () => {
  it('the label drops the choice’s own full stop before it adds its verdict', () => {
    const a = code(PAGE18);
    // B5 (owner answers 2026-12-15): the verdict now comes from scoredVerdict (a not-passed attempt never speaks
    // "The correct decision"; pinned in test/answers1215_SB_20261215.test.ts). The full stop rule is the same:
    // a choice that gets a verdict drops its own full stop first.
    assert.ok(a.includes("accessibilityLabel={`${verdict ? c.text.replace(/\\.$/, '') : c.text}${verdict}`}"));
    assert.ok(a.includes("const verdict = scored ? scoredVerdict({ passed, selected: sel, isRightChoice }) : '';"));
    assert.ok(!a.includes('accessibilityLabel={`${c.text}${scored ?'));
  });
  it('with the real choices, no label holds two full stops in a row', () => {
    let n = 0;
    for (const item of ASSESSMENT as { id: string; correctId: string; choices: { id: string; text: string }[] }[]) {
      for (const c of item.choices) {
        // T4 (owner answers 2026-12-15, pinned in test/answers1215_SA_20261215.test.ts): a choice has no final full stop of its own; the label adds the only one
        assert.doesNotMatch(c.text, /\.$/, `${item.id}/${c.id}: no final full stop`);
        for (const tail of ['. The correct decision.', '. Your answer, not correct.', '. Your answer, correct.']) {
          const label = `${c.text.replace(/\.$/, '')}${tail}`;
          assert.doesNotMatch(label, /\.\./, `${item.id}/${c.id}`);
          n++;
        }
      }
    }
    assert.ok(n > 0);
  });
});

describe('X2-005 · curly quotes on every learner line of Lesson 15 and the eight sites', () => {
  /** Every string a learner can read: all values, whatever the key. Ids and enums hold no quote marks either. */
  const strings = (v: unknown, out: string[] = []): string[] => {
    if (typeof v === 'string') out.push(v);
    else if (Array.isArray(v)) v.forEach((x) => strings(x, out));
    else if (v && typeof v === 'object') Object.values(v).forEach((x) => strings(x, out));
    return out;
  };
  it('no straight apostrophe or straight double quote in any string of the lesson or the sites', () => {
    const all = [...strings(L15), ...strings(ENVIRONMENTS), ...strings(INSPECT_VARIANTS)];
    assert.ok(all.length > 500);
    for (const s of all) assert.doesNotMatch(s, /['"]/, s.slice(0, 80));
  });
  it('the Lesson 15 lines that changed', () => {
    const src = read(L15_SRC);
    for (const now of [
      'so they show “pending qualified confirmation” until that person acts',
      'You chose “restrict access below and notify the qualified rigger” for a hanging speaker with no approval paperwork.',
      'The object now shows “pending qualified confirmation”.',
      'You inspect a keyboard’s power supply. It has an intact two-pin plug, and its label carries the maker’s double-insulated marking.',
      "text: '“Pending qualified confirmation”, with work held where needed',",
      "text: '“Fixed”, because you reported it to the person who can fix it',",
      "text: '“Certified”, once you add a hard hat and a warning sign below it',",
    ]) {
      assert.ok(src.includes(now), now);
    }
    for (const gone of ['show "pending', 'You chose "restrict', 'shows "pending', "keyboard\\'s", "maker\\'s", '\'"Pending', '\'"Fixed"', '\'"Certified"']) assert.ok(!src.includes(gone), gone);
  });
});

describe('X2-010 · the plan words are measured with the font’s own advances', () => {
  it('the plan words print in the label face: Oswald Medium, letter spacing 0.4', () => {
    const d = read('src/screens/lab/grounding/pages/DecisionCards.tsx');
    assert.ok(d.includes('const FACE = { label: fonts.oswaldMedium,'));
    assert.ok(d.includes("fontFamily: FACE[l.face ?? 'label'],"));
    assert.ok(d.includes("letterSpacing: l.face === 'label' || !l.face ? 0.4 : 0,"));
    assert.ok(code(`${SP}art/d_scene/scene.tsx`).includes('<FigLabels labels={scene.labels} k={k} />'));
    for (const e of ENVIRONMENTS as Env[]) {
      for (const l of PLAN.SCENES[e.id].labels as Label[]) {
        assert.equal(l.face, undefined, `${e.id} "${l.text}": the default (label) face`);
        // every character is in the measured table; the one curly apostrophe counts as the widest capital (never too narrow)
        for (const ch of l.text) assert.ok(OSWALD_TABLE_CHARS.includes(ch) || ch === '’', `${e.id} "${l.text}": ${ch}`);
      }
    }
  });
  it('test/pass1b_SR1 uses those advances, not its own estimate', () => {
    const t = read('test/pass1b_SR1_20261214.test.ts');
    assert.ok(t.includes('const tw = oswaldWidth(l.text, fs, 0.4);'));
    assert.ok(t.includes("const { oswaldWidth } = await import('../src/screens/lab/grounding/art/sharedB/textWidth.ts');"));
    assert.ok(!t.includes('const tw = l.text.length * (fs * 0.5 + 0.4);'));
    // the helper is the font's: a short word in real advances, with its letter spacing
    assert.ok(Math.abs(oswaldWidth('EXIT', 9, 0.4) - (oswaldWidth('EXIT', 9, 0) + 4 * 0.4)) < 1e-9);
    assert.ok(oswaldWidth('EXIT', 9, 0.4) > 0 && oswaldWidth('EXIT', 9, 0.4) < 4 * 9);
  });
});
