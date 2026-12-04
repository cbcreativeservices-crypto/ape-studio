/**
 * Screen Guide rollout — Gate / Expander Lab (2026-10-31) — receipts.
 * Pattern: test/screenGuide_chain_20261031.test.ts (a LabShell lab).
 *
 *   1. a guide for every LabShell tab the lab offers — EXPLORE, LEARN, CHECK —
 *      all five sections, the copy rules, 2–3 TRY THIS;
 *   2. every step fits its no-scroll budget;
 *   3. the guide quotes the screen's REAL names (fxLabConfigs gateConfig,
 *      FxLabScreen, fxAnim, fxViz, the lesson, the check);
 *   4. the TRY THIS numbers follow from the lab's own model (gateEventGr.ts:
 *      ONE model for the GR graph, the GR meter, GR PEAK and the sound drawn on
 *      OUT; rewritten 2026-12-04 with the display, to the Compression
 *      standard), re-run here. GR PEAK and the GR graph show with the sound
 *      off, so no line quotes a measured number. The engine pins stay: on the
 *      CLICK 90 the default THRESH −35 dB opens on every click (D41 fix
 *      2026-11-01: the lab writes the gate attack, 1 ms; at the engine's own
 *      10 ms default the click never opened it);
 *   5. wiring (TODO until the shared FxLabScreen pass-through lands) + chip.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const ROOT = process.cwd();
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const code = (p: string) => read(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');

const { GATE_SCREEN_GUIDES, gateScreenGuide } = await import('../src/screens/lab/gateScreenGuides.ts');
const { SCREEN_GUIDE_SECTIONS, SCREEN_GUIDE_BUDGET } = await import('../src/features/lab/screenGuide/types.ts');

type Guide = Record<string, string[]>;
const SECTION_KEYS = SCREEN_GUIDE_SECTIONS.map((s: { key: string }) => s.key);
const GUIDES = GATE_SCREEN_GUIDES as unknown as Record<string, Guide>;
const allGuides = Object.entries(GUIDES);
const textOf = (gd: Guide) => SECTION_KEYS.map((k: string) => gd[k].join('\n')).join('\n');

const CFG = code('src/screens/lab/fxLabConfigs.tsx');
const GATE = CFG.slice(CFG.indexOf('const gateConfig'), CFG.indexOf('export const GateLabScreen'));
assert.match(CFG, /const srcClick = \(bpm: number\) => \(\{ label: `CLICK \$\{bpm\}`/);
const SRC = [
  GATE,
  /sources: \[SRC_GATE_EVENT, \{ \.\.\.srcClick\(90\), blurb: GATE_CLICK_BLURB \}, \{ \.\.\.SRC_PINK, blurb: GATE_PINK_BLURB \}\]/.test(GATE) ? 'CLICK 90' : '',
  CFG.slice(0, CFG.indexOf('// Retrieval checks')),
  code('src/screens/lab/FxLabScreen.tsx'),
  code('src/screens/lab/fxAnim.tsx'),
  code('src/features/lab/fxViz.tsx'),
  code('src/screens/lab/LabShell.tsx'),
  code('src/features/lab/guidedLessons/GuidedLessonSheet.tsx'),
  code('src/components/LabUnderstandingCheck.tsx'),
].join('\n');
const LESSON = (() => {
  const c = code('src/features/lab/guidedLessons/content.ts');
  return c.slice(c.indexOf('  gate: {'), c.indexOf('  limiter: {'));
})();
const CHECKS = (() => {
  const c = code('src/features/lab/understandingChecks.ts');
  return c.slice(c.indexOf('const GATE'), c.indexOf('const LIMITER'));
})();

describe('1. every Gate / Expander screen has a complete guide', () => {
  it('one guide per LabShell tab: explore + learn + check', () => {
    assert.deepEqual(Object.keys(GUIDES).sort(), ['check', 'explore', 'learn']);
    assert.match(code('src/features/lab/understandingChecks.ts'), /^\s*gate: GATE,/m);
    assert.equal((CHECKS.match(/^\s{4}id: '/gm) ?? []).length, 4);
    assert.match(GUIDES.check.seeing.join(' '), /four questions/);
    for (const m of ['explore', 'learn', 'check']) assert.equal(gateScreenGuide(m), GUIDES[m]);
    assert.equal(gateScreenGuide('other'), undefined);
  });
  for (const [id, gd] of allGuides) {
    it(`${id}: all five sections, 1–5 bullets each, none empty; TRY THIS is 2–3`, () => {
      assert.deepEqual(Object.keys(gd).filter((k) => k !== 'intro').sort(), [...SECTION_KEYS].sort());
      // the intro card (Guided Lessons return 2026-11-08): learning ≤ 30 words, start ≤ 40
      const intro = (gd as unknown as { intro?: { learning: string; start: string } }).intro;
      assert.ok(intro, `${id}: no intro`);
      assert.ok(intro.learning.trim().split(/\s+/).length <= 30, `${id}: intro.learning over 30 words`);
      assert.ok(intro.start.trim().split(/\s+/).length <= 40, `${id}: intro.start over 40 words`);
      for (const k of SECTION_KEYS) {
        assert.ok(gd[k].length >= 1 && gd[k].length <= 5, `${id}.${k}: ${gd[k].length} bullets`);
        for (const line of gd[k]) assert.ok(line.trim().length > 10, `${id}.${k}: a blank bullet`);
      }
      assert.ok(gd.tryThis.length >= 2 && gd.tryThis.length <= 3);
    });
  }
  it('house copy rules', () => {
    for (const [id, gd] of allGuides) {
      const t = textOf(gd);
      assert.doesNotMatch(t, /\byou(’|')?ll (master|build|mix|be able)|\bmaster(y|ed|ing)\b|\byou will learn to\b/i, `${id}: claims a skill`);
      assert.doesNotMatch(t, /\b\d+\s+of\s+\d+\b/i, `${id}: an "N of total"`);
      assert.doesNotMatch(t, /\brecommend/i, `${id}: "recommend"`);
      assert.doesNotMatch(t, /\b(TODO|FIXME|placeholder|walkthrough|owner 20\d\d|engine build|dev client|v6)\b/i, `${id}: a build note`);
      assert.doesNotMatch(t, /\b(Waves|UAD|Universal Audio|SSL|Neve|API|Drawmer|Fairchild|Urei|Lexicon|Eventide|Boss|TC Electronic|Midas|dbx)\b/, `${id}: a gear maker/model name`);
    }
  });
});

describe('2. every step fits its no-scroll budget', () => {
  it('low ≤ 410, high ≤ 700, one TRY THIS item ≤ 200', () => {
    const over: string[] = [];
    for (const [id, gd] of allGuides) {
      for (const s of SCREEN_GUIDE_SECTIONS as readonly { key: string; place: string }[]) {
        if (s.place === 'strip') {
          for (const item of gd.tryThis) if (item.length > SCREEN_GUIDE_BUDGET.tryItem) over.push(`${id}.tryThis (${item.length}): ${item.slice(0, 40)}…`);
          continue;
        }
        const n = gd[s.key].join(' ').length;
        const cap = s.place === 'high' ? SCREEN_GUIDE_BUDGET.high : SCREEN_GUIDE_BUDGET.low;
        if (n > cap) over.push(`${id}.${s.key}: ${n} > ${cap}`);
      }
    }
    assert.deepEqual(over, []);
  });
});

describe('3. each guide quotes its screen’s real names', () => {
  const NAMES: Record<string, string[]> = {
    explore: [
      'IN', 'OUT', 'GATE', 'GR', 'GR PEAK', 'MODEL', 'THRESH', 'RANGE',
      '−20 dB GENTLE', '−40 dB', '−70 dB SILENCE', 'HOLD', 'RLS', '20 ms FAST', '100 ms', '500 ms', 'SOURCE', 'SOUND EVENT 1 kHz', 'CLICK 90', 'PINK NOISE',
      'LAB NOTES', 'GATE ATTENUATION', 'DESIGNED RESPONSE', 'GUIDED LESSON', 'THE AUDIO PATH',
      // Phase 3, lab fix round (owner 2026-11-14, decision 3: a plain one-line model note instead of all-caps badges).
      'is a model',
    ],
    learn: ['LEARN', 'EXPLORE', 'CHECK', 'CONTROLS', 'COMMON MISTAKES', 'PRO TIPS', 'FORMULA / CONCEPT', 'GUIDED LESSON', 'LAB NOTES', 'THRESH', 'Attack', 'HOLD', 'RLS', 'RANGE', 'Hysteresis', 'Lookahead', 'SOUND EVENT 1 kHz', 'PINK NOISE', '20 ms FAST', '−70 dB SILENCE', '−20 dB GENTLE'],
    // '−20 dB GENTLE' left the CHECK guide (decision 6, 2026-11-08): it was the range-partial answer's setting
    check: ['CHECK YOUR UNDERSTANDING', 'CORRECT', 'NOT QUITE — TRY ANOTHER', '✓', 'LEARN', 'EXPLORE', 'SOUND EVENT 1 kHz', 'GR PEAK', 'RANGE', 'HOLD', 'THRESH', 'CONTROLS'],
  };
  it('a name list for every screen', () => assert.deepEqual(Object.keys(NAMES).sort(), Object.keys(GUIDES).sort()));
  for (const [id, names] of Object.entries(NAMES)) {
    it(`${id}: every pinned name is on the screen AND in the guide`, () => {
      const gt = textOf(GUIDES[id]);
      const src = SRC + '\n' + LESSON + '\n' + CHECKS;
      for (const n of names) {
        assert.ok(src.includes(n), `${id}: "${n}" is no longer in the lab source — update the guide`);
        assert.ok(gt.includes(n), `${id}: the guide never names "${n}"`);
      }
    });
  }
  it('no guide names what left the screen with the old drawing', () => {
    for (const [id, gd] of allGuides) {
      const t = textOf(gd) + ' ' + JSON.stringify((gd as unknown as { intro: unknown }).intro);
      assert.doesNotMatch(t, /DRUM-HIT|drum hit|each hit|between hits|— dB|fader|burst/i, id);
    }
  });
  it('the dock and bezel are exactly what the guide lists', () => {
    assert.match(GATE, /fader: \{ min: -50, max: -20,/);
    assert.match(GUIDES.explore.control.join(' '), /THRESH slider goes from −50 to −20 dB/);
    // 0 / 100 / 300 ms since 2026-12-04 (0 / 10 / 100 before: 10 ms cannot be seen on a 1.3 s sound event)
    assert.match(GATE, /choices: \[0, 100, 300\]\.map\(\(ms\) => \(\{ label: `\$\{ms\} ms`, value: ms \}\)\)/);
    assert.match(GUIDES.explore.control.join(' '), /HOLD: 0, 100 or 300 ms/);
    assert.match(GUIDES.explore.control.join(' '), /SOURCE: SOUND EVENT 1 kHz, CLICK 90 or PINK NOISE\./);
    // Phase 2, lab fix round (owner 2026-11-14: "Begin fixing all bugs found and do obvious ... fixes"): a bezel cell may carry its first-visit caption.
    assert.match(GATE, /bezel: \[\s*\{ k: 'THRESH', paramId: P\.thresholdDb(?:, caption: '[^']*')? \},\s*\{ k: 'RANGE', paramId: P\.rangeDb(?:, caption: '[^']*')? \},\s*\]/);
    assert.match(GATE, /pollGr: 'gate'/);
    assert.match(code('src/screens/lab/FxLabScreen.tsx'), /maxDb=\{pollGr === 'gate' \? 70 : 30\}/);
    assert.match(GUIDES.explore.seeing.join(' '), /The GR graph \(0 to −70 dB\)/);
    assert.equal((GATE.match(/^\s{6}question: '/gm) ?? []).length, 2);
    assert.match(GUIDES.explore.control.join(' '), /two CHECK YOURSELF questions/);
    assert.match(read('src/screens/lab/foundations/bits.tsx'), />CHECK YOURSELF\{/);
  });
  it('LEARN: the header ▶ shows on every tab (LabShell headerAction), so the page says it still plays', () => {
    assert.match(code('src/screens/lab/LabShell.tsx'), /\{headerAction \? <View style=\{styles\.headerAction\}/);
    assert.doesNotMatch(textOf(GUIDES.learn), /Nothing here plays/);
    assert.ok(GUIDES.learn.seeing[0].includes('▶ in the header still plays the sound'));
  });
});

// ── Sample-level re-run of the engine (Effects.hpp DynamicsEffect GateMode) ──
const FS = 48000;
const onePole = (ms: number) => 1 - Math.exp(-1 / (0.001 * Math.max(ms, 0.01) * FS));
const highpass = (f0: number) => {
  const w = 2 * Math.PI * f0, K = 2 * FS, K2 = K * K, A1 = w / Math.SQRT1_2, A0 = w * w, a0 = K2 + A1 * K + A0;
  const c = { b0: K2 / a0, b1: (-2 * K2) / a0, b2: K2 / a0, a1: (2 * A0 - 2 * K2) / a0, a2: (K2 - A1 * K + A0) / a0 };
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return (x: number) => { const y = c.b0 * x + c.b1 * x1 + c.b2 * x2 - c.a1 * y1 - c.a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; };
};
/** The gate attack the lab writes (gateConfig `fixed`, param 3). */
const ATTACK_MS = 1;
/** The engine's gate, at the lab's written attack. */
const gate = (thr: number, rangeDb: number, holdMs: number, relMs: number, attMs = ATTACK_MS) => {
  let env = 0, g = 1, holdLeft = 0;
  const aA = onePole(attMs), aR = onePole(relMs), holdN = Math.floor(holdMs * 0.001 * FS), floor = 10 ** (rangeDb / 20);
  return (x: number) => {
    const ax = Math.abs(x);
    env += (ax > env ? aA : aR) * (ax - env);
    if (20 * Math.log10(env + 1e-9) > thr) { holdLeft = holdN; g += aA * (1 - g); }
    else if (holdLeft > 0) holdLeft--;
    else g += aR * (floor - g);
    return -20 * Math.log10(g + 1e-9);
  };
};
const click = (bpm: number) => (i: number) => {
  const t = (i / FS) % (60 / bpm);
  return t < 0.005 ? 0.1 * 0.5 * (1 - Math.cos((2 * Math.PI * t) / 0.005)) * Math.sin(2 * Math.PI * 1000 * t) : 0;
};
const run = (thr: number, range: number, hold: number, rel: number, speaker: boolean, attMs = ATTACK_MS) => {
  const hp = speaker ? highpass(150) : (x: number) => x;
  const d = gate(thr, range, hold, rel, attMs);
  const src = click(90);
  let mn = Infinity, mx = -Infinity;
  for (let i = 0; i < FS * 4; i++) {
    const gr = d(hp(src(i)));
    if (i >= FS * 2) { mn = Math.min(mn, gr); mx = Math.max(mx, gr); }
  }
  return { mn: +mn.toFixed(1) + 0, mx: +mx.toFixed(1) + 0 };
};

const G = await import('../src/screens/lab/gateEventGr.ts');
const r1 = (x: number) => +x.toFixed(1) + 0;
/** GR PEAK on the SOUND EVENT, as the display and the stopped GR readout show it. */
const peak = (thr: number, range = -40, hold = 0, rls = 100) => r1(G.gateEventGrPeakDb(thr, range, hold, rls));

describe('4. the TRY THIS numbers follow from the lab and its model', () => {
  it('the inputs: three sources at −20 dBFS, the defaults (−35, −40, 0 ms, 100 ms), the engine’s gate, the 1 ms attack the lab writes', () => {
    const fx = code('modules/ape-dsp/ios/core/Effects.hpp');
    assert.match(code('src/screens/lab/FxLabScreen.tsx'), /const GEN_LEVEL_DB = -20;/);
    assert.match(GATE, /sources: \[SRC_GATE_EVENT, \{ \.\.\.srcClick\(90\), blurb: GATE_CLICK_BLURB \}, \{ \.\.\.SRC_PINK, blurb: GATE_PINK_BLURB \}\]/);
    assert.match(GATE, /choices: \[-50, -35, -20\][\s\S]*?initial: -35,/);
    assert.match(GATE, /label: 'HOLD'[\s\S]*?initial: 0,/);
    assert.match(GATE, /label: 'RELEASE', short: 'RLS'[\s\S]*?initial: 100,/);
    // the SOUND EVENT: a note peaking at −20 dBFS and held at −28, then a quiet part at −45; 1.3 s, every 3 s
    assert.deepEqual(
      [G.GATE_EVENT_PEAK_DB, G.GATE_EVENT_HELD_DB, G.GATE_EVENT_QUIET_DB, G.GATE_EVENT_MS, G.GATE_EVENT_PERIOD_MS],
      [-20, -28, -45, 1300, 3000],
    );
    assert.match(CFG, /label: 'SOUND EVENT 1 kHz',[\s\S]*?gen: \{ mode: GEN_MODES\.sine, frequency: 1000,[\s\S]*?paceMs: 3000,/);
    // the lab WRITES param 3 (attack) = 1 ms on every start (no ATTACK control),
    // and the display's model uses the same value
    assert.match(GATE, /fixed: \[\{ paramId: P\.attackMs, value: 1 \}\],/);
    assert.match(GATE, /attackMs: 1,/);
    assert.equal(G.GATE_ATTACK_MS, 1);
    assert.match(code('src/screens/lab/FxLabScreen.tsx'), /for \(const f of config\.fixed \?\? \[\]\) ApeDsp\.fxSet\(config\.fxId, f\.paramId, f\.value\);/);
    assert.match(fx, /case 3: attackMs_\.store\(fx::clampd\(v, 0\.05, 500\.0\)\); break;/);
    assert.match(fx, /const double aA = fx::onePole\(mode_ == LimiterMode \? 0\.1 : attackMs_\.load\(\), fs_\);/);
    assert.match(fx, /if \(envDb > thr\) \{\s*holdLeft_ = holdSamples;\s*gGate_ \+= aA \* \(1\.0 - gGate_\);/);
    assert.match(fx, /gGate_ \+= aR \* \(floorG - gGate_\);/);
  });
  it('GR PEAK on the display, the stopped GR readout and the GR meter’s MODEL are that one model', () => {
    assert.match(GATE, /\? gateEventGrPeakDb\(v\[P\.thresholdDb\], v\[P\.rangeDb\], v\[P\.holdMs\], v\[P\.releaseMs\]\)/);
    const anim = code('src/screens/lab/fxAnim.tsx');
    const flow = anim.slice(anim.indexOf('function GateFlow('), anim.indexOf('export function FxAnimHero('));
    assert.match(flow, /\? gateEventGrPeakDb\(thresholdDb, rangeDb, holdMs, releaseMs\)/);
    assert.match(flow, /const grReadout = `GR PEAK \$\{grPeakDb\.toFixed\(1\)\} dB`;/);
  });
  it('EXPLORE 1 + LEARN 2 + CHECK 1: SOUND EVENT, THRESH −35 → GR PEAK 20.0 / 40.0 / 70.0; the quiet part on OUT gets smaller each time', () => {
    assert.deepEqual([-20, -40, -70].map((r) => peak(-35, r)), [20, 40, 70]);
    const quietOut = [-20, -40, -70].map((r) => r1(G.gateEventOutDb(-35, r, 0, 100, 1200)));
    assert.deepEqual(quietOut, [-65, -85, -115]);
    // the note opens the gate, the quiet part does not (the guide's "changes" line)
    assert.ok(G.gateEventGrAtMs(-35, -40, 0, 100, 200) < 0.05, 'open on the note');
    assert.ok(G.gateEventGrAtMs(-35, -40, 0, 100, 1200) > 39.5, 'closed on the quiet part');
  });
  it('EXPLORE 2: RANGE −40 → THRESH −50 reads 0.0 (the quiet part is over it too); THRESH −20 reads 40.0 (nothing opens the gate)', () => {
    assert.equal(peak(-50), 0);
    assert.ok(G.GATE_EVENT_QUIET_DB > -50);
    assert.equal(peak(-20), 40);
    for (const ms of [5, 20, 200, 700, 1200]) assert.ok(G.gateEventGrAtMs(-20, -40, 0, 100, ms) > 39.9, `closed at ${ms} ms`);
    // the peak is exactly −20 dBFS, never over it
    let top = -Infinity;
    for (let ms = 0; ms < 1300; ms += 0.5) top = Math.max(top, G.gateEventLevelDb(ms));
    assert.ok(top <= -20 && top > -20.1, `${top}`);
  });
  it('EXPLORE 3: THRESH −35, RANGE −40, HOLD 0, RLS 500 → GR PEAK 32.5: not fully closed when the sound event ends', () => {
    assert.equal(peak(-35, -40, 0, 500), 32.5);
    // within 1 dB of closed only about a second after the event has ended (1300 ms)
    assert.ok(G.gateEventClosedMs(-35, -40, 0, 500) > G.GATE_EVENT_MS + 900);
    assert.ok(Math.abs(G.gateEventGrAtMs(-35, -40, 0, 500, G.GATE_EVENT_MS - 1) - 32.5) < 0.1, 'GR PEAK is the GR as the event ends');
    assert.ok(G.gateEventClosedMs(-35, -40, 0, 100) > 0 && G.gateEventClosedMs(-35, -40, 0, 100) < G.GATE_EVENT_MS, 'at 100 ms it does close while the event sounds');
  });
  it('LEARN 1: PINK NOISE, THRESH −21, RLS 20 → the GR graph jumps up and down at HOLD 0 ms and stays at 0 dB at HOLD 300 ms', () => {
    const at0 = G.gateNoiseStats(-21, -40, 0, 20);
    assert.ok(at0.closes > 50 && at0.deepestDb > 25, `${at0.closes} closes in 3 s, as deep as ${at0.deepestDb.toFixed(1)} dB`);
    // ten minutes of the drawing's noise: HOLD 300 ms never lets the gate start to close (HOLD 100 ms does, about once in 20 s)
    const run = G.gateNoiseGrRun(-21, -40, 300, 20, 600_000, 600_000, 1);
    assert.equal(r1(run.reduce((m, g) => (g > m ? g : m), 0)), 0);
  });
  for (const speaker of [false, true]) {
    const route = speaker ? 'phone speaker' : 'headphones';
    it(`ENGINE, DEFAULT (D41 fix) on ${route}: CLICK 90, THRESH −35, HOLD 0, RLS 100 → the click opens the gate every time; THRESH −20 never does`, () => {
      for (const range of [-20, -40, -70]) {
        const r = run(-35, range, 0, 100, speaker);
        assert.equal(r.mn, 0, `RANGE ${range}: opens to GR 0.0`);
        assert.ok(r.mx > -range * 0.5, `RANGE ${range}: closes again between clicks (${r.mx})`);
        const shut = run(-20, range, 0, 100, speaker);
        assert.deepEqual([shut.mn, shut.mx], [-range, -range], `THRESH −20, RANGE ${range}`);
      }
      // the old fault, pinned so it cannot come back: at the engine's own 10 ms the default never opened
      const old = run(-35, -40, 0, 100, speaker, 10);
      assert.deepEqual([old.mn, old.mx], [40, 40]);
    });
  }
  it('the guide states exactly those readings', () => {
    const t = GUIDES.explore.tryThis;
    assert.equal(t[0], 'On SOUND EVENT 1 kHz with THRESH −35 dB, HOLD 0 ms and RLS 100 ms, try RANGE at −20, −40 and −70 dB: GR PEAK reads 20.0, 40.0, then 70.0 dB. The quiet part on OUT is quieter, shown smaller, each time.');
    assert.equal(t[1], 'With RANGE at −40 dB, drag THRESH down to −50 dB: GR PEAK falls to 0.0, because the quiet part is now over the threshold too. Drag it up to −20 dB: nothing opens the gate, and GR PEAK reads 40.0.');
    assert.equal(t[2], 'With THRESH −35 dB, RANGE −40 dB and HOLD 0 ms, set RLS to 500 ms: GR PEAK reads 32.5 dB, because the gate is not fully closed when the sound event ends.');
    // the opening state
    assert.match(GUIDES.explore.changes.join(' '), /At the starting THRESH −35 dB the note opens the gate and the quiet part does not\. At −50 dB both do; at −20 dB nothing does\./);
    for (const gd of allGuides.map(([, g]) => g)) for (const k of SECTION_KEYS) assert.doesNotMatch(gd[k].join(' '), /never registers/);
    assert.equal(GUIDES.learn.tryThis[0], 'Read the COMMON MISTAKES line about a fast RLS. Then on EXPLORE set PINK NOISE, THRESH −21 dB and RLS 20 ms FAST: the GR graph jumps up and down at HOLD 0 ms and stays at 0 dB at HOLD 300 ms.');
    assert.equal(GUIDES.learn.tryThis[1], 'Read the mistake on full silence. Then on EXPLORE (SOUND EVENT 1 kHz, THRESH −35 dB, HOLD 0 ms, RLS 100 ms) try RANGE at −70 dB SILENCE, then −20 dB GENTLE: GR PEAK reads 70.0 dB, then 20.0 dB.');
    // CHECK (decision 6, 2026-11-08): HOLD is the hold-meaning answer itself, so the line points to where it is taught
    // owner 2026-11-21: 'Build all 40' (collapsed-sections proposal): the LEARN block starts closed, so the guide says open it.
    assert.match(GUIDES.check.tryThis[1], /Open CONTROLS on LEARN and read the HOLD entry, or long-press the HOLD key on EXPLORE/);
    assert.match(GATE, /label: 'HOLD', paramId: P\.holdMs, lessonKey: 'hold',/);
    assert.doesNotMatch(GUIDES.check.tryThis[1], /HOLD 0 ms|100 ms|300 ms|minimum|stays open|GR (rests|stays)/);
    // CHECK RANGE line: a DIFFERENT floor than the range-partial question (−20 dB), re-run above (−40 → 40.0)
    assert.equal(GUIDES.check.tryThis[0], 'Unsure about RANGE? On EXPLORE, pick SOUND EVENT 1 kHz, THRESH −35 dB, RANGE −40 dB, HOLD 0 ms, RLS 100 ms: GR PEAK reads 40.0 dB. What does that mean for the quiet part on OUT?');
    const checkText = [...SECTION_KEYS.map((k: string) => GUIDES.check[k].join(' ')), JSON.stringify((GUIDES.check as unknown as { intro: unknown }).intro)].join(' ');
    assert.doesNotMatch(checkText, /−20 dB GENTLE|20\.0 dB|faintly audible|quieter, not silent|minimum (open )?time|lengthen the RELEASE/);
    // No MEASURED number is quoted: every reading is GR PEAK or the GR graph, the model, which shows with the
    // sound off. A PINK NOISE line speaks of the GR graph only (the phone's noise is route-dependent).
    for (const gd of allGuides.map(([, g]) => g)) for (const line of gd.tryThis) {
      assert.doesNotMatch(line, /GR (readout|meter) reads|\bGR reads\b|GR stays at \d/, line);
      if (/PINK NOISE/.test(line)) assert.ok(/the GR graph/.test(line) && !/GR PEAK reads|\d\.\d dB/.test(line), line);
    }
  });
});

describe('5. wiring + the accuracy-chip decision', () => {
  // The shared FxLabScreen change is not this rollout's, and sibling effect
  // labs proposed different field names (guide / accuracy, screenGuide /
  // accuracyChip) — read them from FxLabScreen, then pin this config.
  const SCREEN_SRC = code('src/screens/lab/FxLabScreen.tsx');
  const guideKey = SCREEN_SRC.match(/<LabShell[\s\S]*?guide=\{config\.(\w+)\}/)?.[1];
  const accKey = SCREEN_SRC.match(/<LabShell[\s\S]*?accuracy=\{config\.(\w+)/)?.[1];
  const wired = guideKey != null;
  it('wiring: LabShell gets this lab’s per-tab guide, and no AccuracyNote chip', { todo: wired ? false : 'needs the shared FxLabScreen / fxLabConfigs change (12 effect labs share them — see the rollout report)' }, () => {
    if (!wired) return; // TODO until the shared files are wired; enforced from then on
    assert.ok(accKey, 'FxLabScreen forwards a guide but no accuracy flag');
    assert.ok(GATE.includes(`${guideKey}: gateScreenGuide,`), `config lacks ${guideKey}: gateScreenGuide`);
    assert.ok(GATE.includes(`${accKey}: false,`), `config lacks ${accKey}: false`);
  });
  it('a CONCEPT lab: no mic, no real-world measurement', () => {
    const fxs = code('src/screens/lab/FxLabScreen.tsx');
    assert.doesNotMatch(fxs, /useMicrophone|getUserMedia|AudioRecorder|requestRecordingPermissions|getFrame|getMeterFrame/);
  });
});
