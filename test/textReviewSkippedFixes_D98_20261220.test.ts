/**
 * Text review D98 (2026-12-10 reviewer): the items skipped on 2026-12-13 only
 * because a test pinned the old wording or a length budget, applied
 * 2026-12-20. Logic is pinned by behavior; wording by the source text (line
 * endings normalised: Windows checkouts are CRLF).
 * wording updated 2026-12-24, text audit
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('.') && !/\.[cm]?[jt]sx?$/.test(specifier) && context.parentURL) {
      const candidate = new URL(`${specifier}.ts`, context.parentURL);
      if (existsSync(fileURLToPath(candidate))) return { url: candidate.href, shortCircuit: true };
      const index = new URL(`${specifier}/index.ts`, context.parentURL);
      if (existsSync(fileURLToPath(index))) return { url: index.href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8').replace(/\r\n/g, '\n');
const RD = 'src/screens/lab/roomdesign';
const SP = 'src/screens/lab/stageplot';

describe('D98 Room Design (16-1/2/3, 16-6, 16-10)', async () => {
  const { ROOM_SCREEN_GUIDES: roomdesignScreenGuides } = (await import('../src/screens/lab/roomdesign/roomdesignScreenGuides.ts')) as unknown as { ROOM_SCREEN_GUIDES: Record<string, { seeing: string[]; control: string[] }> };
  const M = await import('../src/screens/lab/roomdesign/roomModel.ts');

  it('16-1/2/3: the review guide follows the page order (NEXT STEPS first, two tables under GO DEEPER, then MEASURE and SAVED)', () => {
    const g = roomdesignScreenGuides.review;
    assert.ok(g, 'review guide found');
    const seeing = g.seeing.join(' ');
    assert.match(seeing, /^A report on your design\. No score, on purpose\. SUGGESTED NEXT STEPS comes first\. GO DEEPER opens ROOM AND LAYOUT \(CALCULATED\)/);
    assert.ok(seeing.includes('It also opens LIKELY ACOUSTIC BEHAVIOR (ESTIMATED; modes CALCULATED for a rectangle): THE PLAN AS REVIEWED'));
    assert.ok(seeing.includes('Below GO DEEPER: MEASURE VERSUS ESTIMATE and SAVED DESIGNS — BEFORE AND AFTER.'));
    assert.doesNotMatch(seeing, /Then SUGGESTED NEXT STEPS/);
    assert.ok(seeing.length <= 410, `seeing is ${seeing.length} > 410`);
    assert.equal(g.control[0], 'Scroll to read. In GO DEEPER, tap FULL SCREEN under the plan to see it large.');
    // the page really is in that order
    const page = read(`${RD}/modules/modReview.tsx`);
    const at = (t: string) => page.indexOf(t);
    assert.ok(at('title="SUGGESTED NEXT STEPS"') < at('<GoDeeper'));
    assert.ok(at('<GoDeeper') < at('title="ROOM AND LAYOUT"'));
    assert.ok(at('title="LIKELY ACOUSTIC BEHAVIOR"') < at('</GoDeeper>'));
    assert.ok(at('</GoDeeper>') < at('title="MEASURE VERSUS ESTIMATE"'));
    assert.ok(at('title="MEASURE VERSUS ESTIMATE"') < at('title="SAVED DESIGNS — BEFORE AND AFTER"'));
  });

  it('16-6: a speaker’s distance flag is in the learner’s units and says “farther” (US)', () => {
    const d = M.defaultDesign('metric');
    const lay = d.layouts[0];
    const C = { role: 'C' as const, x: lay.listener.x, y: lay.listener.y - 0.5, z: 1.2, toeDeg: 0 };
    const LS = { role: 'LS' as const, x: lay.listener.x - 2.5, y: lay.listener.y + 1.5, z: 1.2, toeDeg: 0 };
    const full = { ...lay, speakers: [...lay.speakers, C, LS] };
    const metric = M.channelGeometry(full, 'metric');
    const imperial = M.channelGeometry(full, 'imperial');
    const flag = (g: typeof metric, r: string, w: RegExp) => g.find((x) => x.role === r)!.flags.find((f) => w.test(f)) ?? '';
    assert.match(flag(metric, 'C', /than L/), /^\d+ cm nearer than L$|^\d\.\d\d m nearer than L$/);
    assert.match(flag(imperial, 'C', /than L/), /″ nearer than L$|ft .*nearer than L$/);
    assert.doesNotMatch(flag(imperial, 'C', /than L/), /cm|m /);
    assert.match(flag(metric, 'LS', /than L/), / farther than L$/);
    assert.match(flag(imperial, 'LS', /than L/), / farther than L$/);
    const src = read(`${RD}/roomModel.ts`);
    assert.doesNotMatch(src, /'further'/);
    assert.ok(read(`${RD}/modules/modMonitoring.tsx`).includes('channelGeometry(lay, units)'));
  });

  it('16-10: the surfaces caption prints ft² and ft³ with FEET · INCHES; the metric line and the owner’s 17b words are unchanged', () => {
    const s = read(`${RD}/modules/modCreate.tsx`);
    // owner decision 17b and audit R061297 still hold, word for word
    assert.ok(s.includes('ceiling ${ceilingArea(room).toFixed(1)} m² (measured along its shape, so larger than the floor)'));
    assert.ok(s.includes('Floor and ceiling ${area.toFixed(1)} m² each` : `Floor ${area.toFixed(1)} m², ceiling ${ceilingArea(room).toFixed(1)} m² (measured along its shape, so larger than the floor)`}; volume'));
    // the imperial line says the same in ft² / ft³
    assert.ok(s.includes("<Caption>{units === 'metric'"));
    assert.ok(s.includes('`Floor and ceiling ${ft2(area)} ft² each` : `Floor ${ft2(area)} ft², ceiling ${ft2(ceilingArea(room))} ft² (measured along its shape, so larger than the floor)`}; volume ${ft3(roomVolume(room))} ft³.`'));
    assert.ok(s.includes('const ft2 = (m2: number) => (m2 / 0.09290304).toFixed(0);'));
    assert.ok(s.includes('const ft3 = (m3: number) => (m3 / 0.028316846592).toFixed(0);'));
    assert.ok(s.includes('<SurfaceTray room={room} units={units} '));
  });
});

describe('D98 Stage Plot (17-6, 17-19, round across, FACE key, 17-2)', async () => {
  const NOW = 1_800_000_000_000;
  const { spFromTemplate } = await import('../src/features/stageplot/spTemplates.ts');
  const Mdl = await import('../src/features/stageplot/spModel.ts');
  const P = await import('../src/features/stageplot/spPacket.ts');
  const { spPacketHtml } = await import('../src/features/stageplot/spPacketHtml.ts');
  const G = await import('../src/screens/lab/stageplot/stage/stageGeom.ts');
  const four = () => spFromTemplate('four-piece', { id: 'p-four', now: NOW, band: 'The Example Four' });
  const docOf = (p: ReturnType<typeof four>) => P.spBuildDoc(P.spBuildSnapshot(p, { paper: 'letter', packet: 'full' }, NOW));

  it('17-6: on a round stage the drawing’s label names the side at the bottom, not “the audience”; other stages are unchanged', () => {
    const rectHtml = spPacketHtml(docOf(four()));
    assert.match(rectHtml, /aria-label="Stage plot drawing, seen from above, with the audience at the bottom\. /);
    const round = Mdl.spSetStageShape(four(), { shape: 'round', roundRef: 'Bar' });
    const roundHtml = spPacketHtml(docOf(round));
    assert.match(roundHtml, /aria-label="Stage plot drawing, seen from above, with the Bar side at the bottom\. /);
    assert.doesNotMatch(roundHtml, /Stage plot drawing, seen from above, with the audience at the bottom/);
    const view = read(`${SP}/export/PlotView.tsx`);
    assert.ok(view.includes("const bottom = plot.deck?.shape === 'round' ? `with the ${plot.deck.stage.roundRef} side at the bottom` : 'with the audience at the bottom';"));
    assert.ok(view.includes('const about = `Stage plot drawing, seen from above, ${bottom}: ${count}'));
  });

  it('17-19: one socket from a sub-snake reads “socket 5”, never “sockets 5–5”', () => {
    const s = read(`${SP}/inputs/BoxPanel.tsx`);
    assert.ok(s.includes('` · ${f.first === f.last ? `socket ${f.first}` : `sockets ${f.first}–${f.last}`} from ${spBoxName(f.box)}`'));
    assert.ok(!s.includes('` · sockets ${f.first}–${f.last} from'));
  });

  it('round stage: the across words name the stage right / stage left SIDE’s edge, as the depth names the far side', () => {
    const round = Mdl.spSetStageShape(four(), { shape: 'round' });
    const on = G.stageAxisWords(round, 'x', 0.25);
    assert.match(on, /from the stage right side’s edge$|% of the way across from stage right$/, on);
    assert.match(G.stageAxisWords(round, 'x', -0.1), /past the stage right side’s edge$/);
    assert.match(G.stageAxisWords(round, 'x', 1.1), /past the stage left side’s edge$/);
    // a rectangle keeps its words
    assert.match(G.stageAxisWords(four(), 'x', -0.1), /past the stage right edge$/);
    const insp = read(`${SP}/stage/StageInspector.tsx`);
    assert.ok(insp.includes("spShapeOf(p.stage) === 'round' ? 'Type a position to place it exactly. In the round, across is measured from the stage right side’s edge (the left of the drawing). Depth is measured from the far side’s edge (the top).'"));
    assert.ok(insp.includes('Across is measured from the stage right edge (the left of the drawing). Depth is measured from the upstage edge (the top).'));
  });

  it('round stage: the dock’s FACE key stays as narrow as FACE THE AUDIENCE for a long typed side name; the screen reader hears it all', () => {
    const s = read(`${SP}/StageArea.tsx`);
    const line = s.split('\n').find((l) => l.startsWith('export const faceRoundLabel'))!;
    assert.ok(line, 'faceRoundLabel found');
    const body = line.replace(/^export const faceRoundLabel = \(ref: string\): string => /, '').replace(/;$/, '');
    const face = new Function('ref', `return ${body};`) as (ref: string) => string;
    assert.equal(face('FOH'), 'FACE THE FOH SIDE');
    assert.equal(face('Bar'), 'FACE THE BAR SIDE');
    assert.equal(face('Stage door'), 'FACE STAGE DOOR');
    const longest = 'x'.repeat(12); // SP_ROUND_REF_MAX
    assert.ok(face(longest).length <= 'FACE THE AUDIENCE'.length);
    for (const r of ['A', 'FOH', 'Bars', 'Kitch', 'Stage door', longest]) assert.ok(face(r).length <= 18, `${r}: ${face(r)}`);
    assert.ok(s.includes('? { label: faceRoundLabel(spRoundRef(p.stage)), onPress: () => commitTurn(0), a11y: `Turn ${selName} to face the ${spRoundRef(p.stage)} side` }'));
  });

  it('17-2: a percent prints with no space, “125% of the stage width”, as the rest of the panel does', () => {
    const p = Mdl.spEdit(four(), (d: { stage: { width: number | null; depth: number | null } }) => Object.assign(d.stage, { width: null, depth: null }));
    assert.match(G.stageTypedWords(p, 'x', 'position', 150, G.stagePosFraction(p, 'x', 150)), /set to 125% of the stage width\./);
    assert.doesNotMatch(read(`${SP}/stage/stageGeom.ts`), /` % of the stage/);
  });
});

describe('D98 Production (13-10, 13-22, 13-24)', () => {
  it('13-22: the START A PROJECT line says “The process underneath stays the same.”, as Post-Production does', () => {
    const s = read('src/screens/lab/production/ProductionLabScreen.tsx');
    assert.ok(s.includes('the problems you will hit. The process\n              underneath stays the same.'));
    assert.doesNotMatch(s, /The planning\s+process underneath/);
  });
  it('13-24: the debrief warning says “what needs fixing”, which fits a project as well as a plan', () => {
    const s = read('src/screens/lab/production/ProductionActivityScreen.tsx');
    assert.ok(s.includes('This gives the answer away. It explains what the exercise tests and what needs fixing. Read'));
    assert.ok(!s.includes('what is wrong with the plan'));
  });
  it('13-10: equipment is rented, not hired (US)', () => {
    const s = read('src/features/production/preprod/stage4.data.ts');
    assert.ok(s.includes('with no time left to rent more.'));
    assert.ok(!s.includes('hire more'));
  });
});

describe('D98 Miking calibrator card (11-62 follow-on)', () => {
  it('after the run, the BEFORE THE RUN card no longer tells the learner to press RUN, READ AFTER', () => {
    const s = read('src/screens/lab/miking/lessons/shared/measure/CalibratorCheck.tsx');
    assert.ok(s.includes("${preOk ? (post === undefined ? 'That is inside the method’s tolerance: log this reading, then press RUN, READ AFTER.' : 'That is inside the method’s tolerance: it was logged, and the run went ahead.') : out.action}"));
  });
});
