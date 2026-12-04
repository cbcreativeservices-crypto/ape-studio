/**
 * EFFECT LABS ON A TABLET: WHICH DISPLAYS FILL A TALLER GLASS (owner 2026-12-03).
 *
 * Owner, on the Compression display at tablet width (it sat between two empty bands): "Yes, fill it". Then, asked
 * about the other effect labs: "Yes, fill them".
 *
 * What is true, seen on screen at 768 x 1024 before the change:
 *   - Only a lab that asks for the M glass gets a taller glass on a tablet (RackUnit TABLET_STAGE_SHARE: S 0, M 0.34).
 *     Of the effect labs that is Compression and EQ. EQ's glass was 346 units and its drawing 166: two empty bands.
 *   - The other ten effect labs ask for the S glass. On a tablet their glass is the phone's 158 units and their
 *     118-unit flow sits in it with the same 20-unit margins as on a phone. There is no tall band to fill.
 * So the fill is Compression (test/walkthroughCompression section 10) and EQ (here).
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const ANIM = read('src/screens/lab/fxAnim.tsx');
const SCREEN = read('src/screens/lab/FxLabScreen.tsx');
const RACK = read('src/screens/lab/rack/RackUnit.tsx');
const n = (name: string) => Number(ANIM.match(new RegExp(`const ${name} = (\\d+);`))?.[1]);
const eq = ANIM.slice(ANIM.indexOf('function EqFlow('), ANIM.indexOf('function EchoFlow('));

describe('1. which effect labs get a taller glass on a tablet', () => {
  it('the rack grows only an M or L glass with the window; an S glass keeps the phone height', () => {
    assert.match(RACK, /const TABLET_STAGE_SHARE = \{ S: 0, M: 0\.34, L: 0\.4 \} as const;/);
    assert.match(RACK, /const tabletTarget = Math\.min\(Math\.round\(winH \* TABLET_STAGE_SHARE\[size\]\), winH - TABLET_RESERVE\);/);
  });
  it('of the effect labs, only EQ and Compression ask for the M glass', () => {
    assert.match(SCREEN, /size: animOnStage && config\.labId !== 'eq' && config\.pollGr !== 'comp' \? 'S' : 'M',/);
  });
  it('the drawing is told the glass height in glass units', () => {
    assert.match(SCREEN, /\{hasAnim \? <StageGlassUnitsH\.Provider value=\{gh\}>\{anim\}<\/StageGlassUnitsH\.Provider> :/);
    assert.match(read('src/screens/lab/rack/stageAspect.ts'), /export const StageGlassUnitsH = createContext\(0\);/);
  });
});

describe('2. the EQ display fills a taller glass and is unchanged on a phone', () => {
  const FLOW_H = n('FLOW_H');
  const GAP = n('EQ_STRIP_GAP');
  const STRIP = n('EQ_STRIP_H');
  const WAVE = FLOW_H - 44 - GAP;
  const OVER = n('EQ_FILL_OVER');
  const PB = n('EQ_PB');
  /** EqFlow's own arithmetic. */
  const layout = (glass: number) => {
    const fill = glass > OVER ? Math.floor(glass) : WAVE + GAP + STRIP;
    const hw = fill > WAVE + GAP + STRIP ? Math.round((fill - GAP) * (WAVE / (WAVE + STRIP))) : WAVE;
    const sh = fill - GAP - hw;
    return { hw, sh, pb: PB + (sh - STRIP), total: hw + GAP + sh };
  };
  it('source pins: the fill, the wave box, the graph and the plot bottom', () => {
    assert.match(ANIM, /const EQ_WAVE_H = FLOW_H - 44 - EQ_STRIP_GAP;\n[\s\S]{0,260}const EQ_FLOW_H = EQ_WAVE_H \+ EQ_STRIP_GAP \+ EQ_STRIP_H;\s*const EQ_FILL_OVER = 210;/);
    assert.match(eq, /const glassH = useContext\(StageGlassUnitsH\);\s*const fillH = glassH > EQ_FILL_OVER \? Math\.floor\(glassH\) : EQ_FLOW_H;\s*const hw = fillH > EQ_FLOW_H \? Math\.round\(\(fillH - EQ_STRIP_GAP\) \* \(EQ_WAVE_H \/ \(EQ_WAVE_H \+ EQ_STRIP_H\)\)\) : EQ_WAVE_H;/);
    assert.match(eq, /const sh = fillH - EQ_STRIP_GAP - hw;\s*(?:\/\*\*[^\n]*\*\/\s*)?const pb = EQ_PB \+ \(sh - EQ_STRIP_H\);/);
    // every row of the graph hangs from the plot bottom, so the words move with it
    assert.equal(eq.match(/\bEQ_PB\b/g)?.length, 1, 'EQ_PB appears once in EqFlow: where pb is made');
    assert.ok((eq.match(/\bpb\b/g)?.length ?? 0) >= 12);
    assert.match(eq, /\}, \[bands, x0, x1, mid, halfH, dotX, dotY, pb\]\);/, 'the curve is redrawn when the plot grows');
  });
  it('a phone is unchanged: 71 + 3 + 92 = 166 units in the S glass (158: not used) and the M glass (198)', () => {
    assert.equal(WAVE, 71);
    for (const glass of [0, 158, 198, 200, 210]) assert.deepEqual(layout(glass), { hw: 71, sh: 92, pb: 60, total: 166 }, String(glass));
    assert.ok(OVER > 198, 'the fill starts over the phone M glass');
  });
  it('a tablet or desktop glass is filled exactly, both parts grow, and the word rows under the plot keep their 32 units', () => {
    // seen on screen 2026-12-03: 346 units at 768 x 1024 (149 + 3 + 194), 430 at 1050 x 1270 (186 + 3 + 241)
    assert.deepEqual(layout(346), { hw: 149, sh: 194, pb: 162, total: 346 });
    assert.deepEqual(layout(430), { hw: 186, sh: 241, pb: 209, total: 430 });
    for (const glass of [220, 274.4, 346, 406, 464, 546]) {
      const l = layout(glass);
      assert.equal(l.total, Math.floor(glass), `a ${glass}-unit glass is filled`);
      assert.ok(l.hw > 71 && l.sh > 92, JSON.stringify(l));
      assert.equal(l.sh - l.pb, STRIP - PB, 'the rows under the plot keep their height');
      assert.ok(Math.abs(l.hw / l.sh - 71 / 92) < 0.03, 'the two parts keep their proportion');
    }
  });
});

describe('3. the ten compact effect labs: no taller glass on a tablet, so nothing to fill', () => {
  it('their flow is the 118-unit strip, in the S glass on a phone and on a tablet alike', () => {
    assert.equal(n('FLOW_H'), 118);
    assert.equal(Number(SCREEN.match(/const FX_FLOW_PANEL_H = (\d+);/)?.[1]), 118);
    assert.match(ANIM, /function FlowBody\([\s\S]{0,400}?const h = FLOW_H;/);
    assert.match(RACK, /`S` keeps\s*\n\s*\*\s+the phone height: a lab declares S precisely when its drawing is compact/);
  });
});
