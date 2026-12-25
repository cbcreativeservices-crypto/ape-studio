/**
 * Screen Guide rollout — Compression Lab (2026-10-31) — receipts.
 * Pattern: test/screenGuide_chain_20261031.test.ts (a LabShell lab).
 *
 *   1. every screen the learner reaches has a guide — the LabShell tabs
 *      EXPLORE (the rack), LEARN (the lesson) and CHECK (the lab has an
 *      understanding check) — all five sections, the copy rules, 2–3 TRY THIS;
 *   2. every step fits its no-scroll budget (types.ts SCREEN_GUIDE_BUDGET);
 *   3. the guide quotes the screen's REAL names — each one pinned here is in
 *      both the guide and the lab source (fxLabConfigs compConfig, FxLabScreen,
 *      fxAnim, fxViz, the lesson, the check);
 *   4. the TRY THIS numbers follow from the engine (Effects.hpp DynamicsEffect)
 *      and the lab's sources — re-run sample by sample on BOTH routes
 *      (headphones, and the phone speaker's 150 Hz high-pass);
 *   5. wiring + the chip decision. FxLabScreen / fxLabConfigs are SHARED by
 *      twelve effect labs, so this rollout does not edit them: the wiring
 *      assertion is a TODO until the shared FxLabConfig `guide` / `accuracy`
 *      pass-through lands (reported to the coordinator).
 */
// wording updated 2026-12-24, text audit
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const ROOT = process.cwd();
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
/** Source with comments stripped — a name in a comment proves nothing. */
const code = (p: string) => read(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');

const { COMPRESSION_SCREEN_GUIDES, compressionScreenGuide } = await import('../src/screens/lab/compressionScreenGuides.ts');
const { SCREEN_GUIDE_SECTIONS, SCREEN_GUIDE_BUDGET } = await import('../src/features/lab/screenGuide/types.ts');

type Guide = Record<string, string[]>;
const SECTION_KEYS = SCREEN_GUIDE_SECTIONS.map((s: { key: string }) => s.key);
const GUIDES = COMPRESSION_SCREEN_GUIDES as unknown as Record<string, Guide>;
const allGuides = Object.entries(GUIDES);
const textOf = (gd: Guide) => SECTION_KEYS.map((k: string) => gd[k].join('\n')).join('\n');

const CFG = code('src/screens/lab/fxLabConfigs.tsx');
/** compConfig alone, so a name from another lab's config proves nothing. */
const COMP = CFG.slice(CFG.indexOf('const compConfig'), CFG.indexOf('export const CompressionLabScreen'));
/** The source labels are built by templates (srcClick / srcSine): pin the
 *  templates, then add the labels this lab's `sources` line produces. */
assert.match(CFG, /const srcSine = \(hz: number\) => \(\{ label: `SINE \$\{hz\} Hz`/);
assert.match(CFG, /const srcClick = \(bpm: number\) => \(\{ label: `CLICK \$\{bpm\}`/);
const SRC = [
  COMP,
  /sources: \[SRC_BURST_1K, srcClick\(120\), srcSine\(440\), SRC_PINK\]/.test(COMP) ? 'CLICK 120 · SINE 440 Hz' : '',
  CFG.slice(0, CFG.indexOf('// Retrieval checks')), // the shared source specs
  code('src/screens/lab/FxLabScreen.tsx'),
  code('src/screens/lab/fxAnim.tsx'),
  code('src/features/lab/fxViz.tsx'),
  code('src/screens/lab/LabShell.tsx'),
  code('src/screens/lab/rack/RackUnit.tsx'),
  code('src/screens/lab/foundations/bits.tsx'),
  code('src/features/lab/guidedLessons/GuidedLessonSheet.tsx'),
  code('src/components/LabUnderstandingCheck.tsx'),
].join('\n');
const LESSON = (() => {
  const c = code('src/features/lab/guidedLessons/content.ts');
  return c.slice(c.indexOf('  compression: {'), c.indexOf('  gate: {'));
})();
const CHECKS = (() => {
  const c = code('src/features/lab/understandingChecks.ts');
  return c.slice(c.indexOf('const COMPRESSION'), c.indexOf('const GATE'));
})();

describe('1. every Compression screen has a complete guide', () => {
  it('one guide per LabShell tab: explore + learn + check (the lab has an understanding check)', () => {
    assert.deepEqual(Object.keys(GUIDES).sort(), ['check', 'explore', 'learn']);
    assert.match(code('src/features/lab/understandingChecks.ts'), /^\s*compression: COMPRESSION,/m);
    assert.equal((CHECKS.match(/^\s{4}id: '/gm) ?? []).length, 4, 'the CHECK guide says "four questions"');
    assert.match(GUIDES.check.seeing.join(' '), /four questions/);
    for (const m of ['explore', 'learn', 'check']) assert.equal(compressionScreenGuide(m), GUIDES[m]);
    assert.equal(compressionScreenGuide('other'), undefined);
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
        assert.ok(Array.isArray(gd[k]) && gd[k].length >= 1, `${id}.${k} is empty`);
        assert.ok(gd[k].length <= 5, `${id}.${k} has ${gd[k].length} bullets (max 5)`);
        for (const line of gd[k]) assert.ok(typeof line === 'string' && line.trim().length > 10, `${id}.${k}: a blank bullet`);
      }
      assert.ok(gd.tryThis.length >= 2 && gd.tryThis.length <= 3, `${id}: TRY THIS is 2–3 experiments`);
    });
  }
  it('house copy rules: knowledge not skills, no "N of total", no build notes, no "recommend", no brands', () => {
    for (const [id, gd] of allGuides) {
      const t = textOf(gd);
      assert.doesNotMatch(t, /\byou(’|')?ll (master|build|mix|be able)|\bmaster(y|ed|ing)\b|\byou will learn to\b/i, `${id}: claims a skill`);
      assert.doesNotMatch(t, /\b\d+\s+of\s+\d+\b/i, `${id}: an "N of total"`);
      assert.doesNotMatch(t, /\brecommend/i, `${id}: "recommend" (house word is "suggest")`);
      assert.doesNotMatch(t, /\b(TODO|FIXME|placeholder|walkthrough|owner 20\d\d|engine build|dev client|v6)\b/i, `${id}: a build note in learner text`);
      assert.doesNotMatch(t, /\b(Waves|UAD|Universal Audio|SSL|Neve|API|Fairchild|Teletronix|Urei|1176|LA-2A|Lexicon|Eventide|Boss|TC Electronic|Midas|dbx)\b/, `${id}: a gear maker/model name`);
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
      // the display (fxAnim FlowScene + CompFlow) and the GR ladder; the
      // display parts in plain words, IN and OUT, no arrows (rulebook 33).
      'IN', 'OUT', 'COMP', 'GR',
      // bezel keys + the stopped GR value
      // Stopped on BURST the GR cell and the ladder show MODEL (owner 2026-12-03).
      'THRESH', 'RATIO', 'MODEL',
      // dock keys and their choices (compConfig)
      // owner 2026-11-15: "build waves 1 thru 3" (D62 adoption plan, item CMP-02): plain ratio words and a SPEED key.
      'SPEED', 'MAKEUP', 'SOURCE', '4:1', '8:1', 'how fast it grabs', 'how fast it lets go', '0.5 ms FAST', '50 ms PUNCH', '100 ms', '+12 dB',
      'SOUND EVENT 1 kHz', 'CLICK 120', 'SINE 440 Hz', 'PINK NOISE', 'ATTACK', 'RELEASE',
      // the well
      'LAB NOTES', 'GAIN REDUCTION', 'DESIGNED RESPONSE', 'GUIDED LESSON', 'THE AUDIO PATH',
      // the stage badge + the CLICK drawing's note (fxAnim)
      // the CLICK is drawn as the real 5 ms ping since D41 J4 (was 'DRUM-HIT MODEL')
      // Phase 3, lab fix round (owner 2026-11-14, decision 3: a plain one-line model note instead of all-caps badges).
      // owner 2026-12-02: the BURST's note on the drawing.
      'is a model', '0.8 s SOUND EVENT',
    ],
    learn: ['LEARN', 'EXPLORE', 'CHECK', 'CONTROLS', 'COMMON MISTAKES', 'PRO TIPS', 'FORMULA / CONCEPT', 'GUIDED LESSON', 'LAB NOTES', 'THRESH', 'RATIO', 'ATTACK', 'RELEASE', 'MAKEUP', 'SOUND EVENT 1 kHz', '0.5 ms FAST', '50 ms PUNCH'],
    check: ['CHECK YOUR UNDERSTANDING', 'CORRECT', 'NOT QUITE — TRY ANOTHER', '✓', 'LEARN', 'EXPLORE', 'SINE 440 Hz', 'THRESH'],
  };
  it('a name list for every screen', () => {
    assert.deepEqual(Object.keys(NAMES).sort(), Object.keys(GUIDES).sort());
  });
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
  it('the dock is exactly what the guide lists: THRESH fader −50…−10, RATIO, ATK/REL, MAKEUP, SOURCE', () => {
    assert.match(COMP, /label: 'THRESHOLD', short: 'THRESH'/);
    assert.match(COMP, /fader: \{ min: -50, max: -10,/);
    assert.match(GUIDES.explore.control.join(' '), /THRESH slider from −50 to −10 dB/);
    assert.match(COMP, /label: 'RELEASE', paramId: P\.releaseMs[\s\S]*?\[\s*\{ label: '30 ms', value: 30 \},\s*\{ label: '120 ms', value: 120 \},\s*\{ label: '500 ms', value: 500 \},/);
    // owner 2026-11-15: "build waves 1 thru 3" (D62 adoption plan, item CMP-02)
    assert.match(COMP, /id: 'env', label: 'SPEED', paramIds: \[P\.attackMs, P\.releaseMs\]/);
    // Owner 2026-12-02 ("Yes, use BURST"): the BURST opens the lab.
    assert.match(COMP, /sources: \[SRC_BURST_1K, srcClick\(120\), srcSine\(440\), SRC_PINK\]/);
    // Phase 2, lab fix round (owner 2026-11-14: "Begin fixing all bugs found and do obvious ... fixes"): a bezel cell may carry its first-visit caption.
    assert.match(COMP, /bezel: \[\s*\{ k: 'THRESH', paramId: P\.thresholdDb(?:, caption: '[^']*')? \},\s*\{ k: 'RATIO', paramId: P\.ratio(?:, caption: '[^']*')? \},\s*\]/);
    assert.match(COMP, /pollGr: 'comp'/);
    // the lab's own two well questions — "two quick questions"
    assert.equal((COMP.match(/^\s{6}question: '/gm) ?? []).length, 2);
    assert.match(GUIDES.explore.control.join(' '), /two CHECK YOURSELF questions/);
    assert.match(read('src/screens/lab/foundations/bits.tsx'), />CHECK YOURSELF\{/);
  });
  it('LEARN: the header ▶ shows on every tab (LabShell headerAction), so the page says it still plays', () => {
    assert.match(code('src/screens/lab/LabShell.tsx'), /\{headerAction \? <View style=\{styles\.headerAction\}/);
    assert.doesNotMatch(textOf(GUIDES.learn), /Nothing here plays/);
    assert.ok(GUIDES.learn.seeing[0].includes('▶ in the header still plays or stops the sound'));
  });
});

// ── Sample-level re-run of the engine ────────────────────────────────────────
// Effects.hpp DynamicsEffect, Compressor mode: a peak detector on |x| with the
// ATTACK coefficient while the level rises and RELEASE while it falls; GR =
// (detector dB − threshold) × (1 − 1/ratio) above the threshold. Sources from
// Generator.hpp at the lab's −20 dBFS: a sine, and the CLICK — a 5 ms
// Hann-windowed 1 kHz ping every beat. 48 kHz. The speaker route's 150 Hz
// high-pass sits on the generator, before the effects.
const FS = 48000;
/** What today's engine measures on the SOUND EVENT (the ADSR note) at ATTACK 0.5 / 5 / 25 / 100 ms, THRESH −40, 4:1,
 *  RELEASE 30: its deepest GR. The drawing's MODEL reads 15.0 / 14.8 / 9.0 / 9.0 (must-do E5). PUNCH is 50 ms since owner 2026-12-05. */
const ENGINE_ON_NOTE = [14.7, 13.2, 6.3, 4.1];
const onePole = (ms: number) => 1 - Math.exp(-1 / (0.001 * Math.max(ms, 0.01) * FS));
const highpass = (f0: number) => {
  const w = 2 * Math.PI * f0, K = 2 * FS, K2 = K * K, A1 = w / Math.SQRT1_2, A0 = w * w, a0 = K2 + A1 * K + A0;
  const c = { b0: K2 / a0, b1: (-2 * K2) / a0, b2: K2 / a0, a1: (2 * A0 - 2 * K2) / a0, a2: (K2 - A1 * K + A0) / a0 };
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return (x: number) => { const y = c.b0 * x + c.b1 * x1 + c.b2 * x2 - c.a1 * y1 - c.a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; };
};
const comp = (thr: number, ratio: number, attMs: number, relMs: number) => {
  let env = 0;
  const aA = onePole(attMs), aR = onePole(relMs);
  return (x: number) => {
    const ax = Math.abs(x);
    env += (ax > env ? aA : aR) * (ax - env);
    const over = 20 * Math.log10(env + 1e-9) - thr;
    return over > 0 ? over * (1 - 1 / ratio) : 0;
  };
};
const sine = (hz: number) => (i: number) => 0.1 * Math.sin((2 * Math.PI * hz * i) / FS);
const click = (bpm: number) => (i: number) => {
  const t = (i / FS) % (60 / bpm);
  return t < 0.005 ? 0.1 * 0.5 * (1 - Math.cos((2 * Math.PI * t) / 0.005)) * Math.sin(2 * Math.PI * 1000 * t) : 0;
};
/** The GR over the last second of a 2 s run: [min, max], and the readings a
 *  50 ms poll would catch (FxLabScreen GR_POLL_MS). */
const run = (src: (i: number) => number, thr: number, ratio: number, att: number, rel: number, speaker: boolean) => {
  const hp = speaker ? highpass(150) : (x: number) => x;
  const g = comp(thr, ratio, att, rel);
  let mn = Infinity, mx = -Infinity;
  const polls: number[] = [];
  for (let i = 0; i < FS * 2; i++) {
    const gr = g(hp(src(i)));
    if (i >= FS) { mn = Math.min(mn, gr); mx = Math.max(mx, gr); if (i % (FS * 0.05) === 0) polls.push(gr); }
  }
  return { mn, mx, polls };
};

describe('4. the TRY THIS numbers follow from the lab and the engine', () => {
  // Owner 2026-12-02 ("Start RELEASE at 30 ms + burst shading"): the lab opens at RELEASE 30 ms.
  it('the inputs: −20 dBFS sources, the default 4:1 / 5 ms / 30 ms, the engine law, the 5 ms click', () => {
    const fx = code('modules/ape-dsp/ios/core/Effects.hpp');
    assert.match(code('src/screens/lab/FxLabScreen.tsx'), /const GEN_LEVEL_DB = -20;/);
    assert.match(code('src/screens/lab/FxLabScreen.tsx'), /const GR_POLL_MS = 50;/);
    assert.match(COMP, /label: 'RATIO', paramId: P\.ratio[\s\S]*?initial: 4,/);
    assert.match(COMP, /label: 'ATTACK', paramId: P\.attackMs[\s\S]*?initial: 0\.5,/);
    assert.match(COMP, /label: 'RELEASE', paramId: P\.releaseMs[\s\S]*?initial: 30,/);
    assert.match(fx, /if \(x > env_\) env_ \+= aA \* \(x - env_\);\s*else env_ \+= aR \* \(x - env_\);/);
    assert.match(fx, /const double gr = over > 0\.0 \? over \* \(1\.0 - 1\.0 \/ ratio\) : 0\.0;/);
    const gen = read('modules/ape-dsp/ios/core/Generator.hpp');
    assert.match(gen, /if \(t < 0\.005\) \{\s*const double win = 0\.5 \* \(1\.0 - std::cos\(2\.0 \* kPi \* t \/ 0\.005\)\);\s*return win \* std::sin\(2\.0 \* kPi \* 1000\.0 \* t\);/);
    // GR prints as "x.x dB" on the bezel (toFixed(1))
    assert.match(code('src/screens/lab/FxLabScreen.tsx'), /v: running \? grStore\.live\.get\(\) : config\.pollGr === 'comp' && grModelDb != null \? `\$\{grModelDb\.toFixed\(1\)\} dB` : '— dB'/);
  });
  for (const speaker of [false, true]) {
    const route = speaker ? 'phone speaker' : 'headphones';
    it(`EXPLORE 1 on ${route}: SINE 440 at −30 dB (RELEASE 30, the opening 4:1) holds about 7 dB; −20 dB and above read 0.0`, () => {
      // at the opening (owner 2026-12-05, "increase ratio now to 4:1"): RATIO 4:1, ATTACK 0.5 ms
      const a = run(sine(440), -30, 4, 0.5, 30, speaker);
      assert.equal(Math.round(a.mn), 7); assert.equal(Math.round(a.mx), 7); // 7.2 (6 at ATTACK 5, step 4)
      assert.ok(a.mx - a.mn < 0.1, 'it HOLDS (steady tone)');
      for (const thr of [-20, -15, -10]) assert.equal(+run(sine(440), thr, 4, 5, 120, speaker).mx.toFixed(1), 0, `THRESH ${thr}`);
    });
    it(`EXPLORE 2 on ${route}: RATIO 2:1 / 4:1 / 8:1 / 20:1 at −30 (the opening ATTACK 0.5, RELEASE 30) → about 5 / 7 / 8 / 9, all under 10`, () => {
      const got = [2, 4, 8, 20].map((r) => run(sine(440), -30, r, 0.5, 30, speaker).mx);
      assert.deepEqual(got.map(Math.round), [5, 7, 8, 9]);
      for (const g of got) assert.ok(g < 10);
    });
    it(`EXPLORE 3 + LEARN 2 on ${route}: CLICK 120 at −40 kicks then falls to 0.0; 50 ms PUNCH stays 0.0; 0.5 ms FAST kicks deeper`, () => {
      const def = run(click(120), -40, 4, 5, 120, speaker);
      assert.ok(def.mx > 4 && def.mx < 7, `kick ${def.mx.toFixed(1)}`);
      assert.equal(+def.mn.toFixed(1), 0, 'falls back to 0.0 between hits');
      assert.ok(def.polls.some((p) => p > 0.5), 'a 50 ms poll catches the kick');
      assert.equal(+run(click(120), -40, 4, 25, 120, speaker).mx.toFixed(1), 0, '50 ms PUNCH');
      assert.ok(run(click(120), -40, 4, 0.5, 120, speaker).mx > def.mx + 3, '0.5 ms FAST kicks deeper');
    });
    it(`OPENING settings (D41 fix) on ${route}: CLICK 120, THRESH −40, ATTACK 5 ms → GR moves on first play (~5.5 dB a hit)`, () => {
      const open = run(click(120), -40, 4, 5, 120, speaker);
      assert.equal(Math.round(open.mx), 5, `kick ${open.mx.toFixed(1)}`);
      assert.ok(open.polls.some((p) => p > 0.5), 'a 50 ms poll catches it');
      // the old opening (−30) never moved the meter — why the default changed
      assert.equal(+run(click(120), -30, 4, 5, 120, speaker).mx.toFixed(1), 0);
    });
  }
  // the below-threshold reading: true per the engine, but it IS the below-threshold answer,
  // so the CHECK guide no longer walks there (decision 6, 2026-11-08; pinned below)
  it('SINE 440 at THRESH −10 dB reads 0.0', () => {
    assert.equal(+run(sine(440), -10, 4, 5, 120, false).mx.toFixed(1), 0);
  });
  it('the guide states exactly those readings', async () => {
    const G = await import('../src/screens/lab/compBurstGr.ts');
    const t = GUIDES.explore.tryThis;
    assert.match(t[0], /THRESH at −30 dB: GR stays at about 7 dB\. Drag THRESH up to −20 dB: GR falls to 0\.0/);
    // RATIO is a slider since owner 2026-12-02.
    assert.match(t[1], /drag RATIO: 2:1 about 5 dB, 4:1 about 7, 8:1 about 8, 20:1 about 9 — never more than 10 dB/);
    assert.match(COMP, /fader: \{\s*min: 1, max: 20, log: true, snap: compRatioSnap,/);
    assert.match(COMP, /fader: \{ min: 0, max: 12, snap: \(v\) => Math\.round\(v \* 2\) \/ 2, format: compMakeupText, home: 0 \}/);
    // Owner 2026-12-03 ("The attack should change the SLOPE of the GR AND NOT the amount of GR"): no GR PEAK per ATTACK.
    assert.match(t[2], /On SOUND EVENT 1 kHz at THRESH −40 dB, step ATTACK from 0\.5 ms FAST to 50 ms PUNCH: the loud start comes out about 13 dB louder and GR PEAK falls from 15\.0 to 9\.0 dB\. The held part stays turned down\./);
    // …and those numbers are the model's, at the opening (owner 2026-12-05: −30 dB, then 4:1)
    assert.equal(G.compBurstGrPeakDb(-40, 4, 0.5, 30).toFixed(1), '15.0');
    assert.equal(G.compBurstGrPeakDb(-40, 4, 50, 30).toFixed(1), '9.0');
    assert.equal((G.compBurstOutPeakDb(-40, 4, 50, 30) - G.compBurstOutPeakDb(-40, 4, 0.5, 30)).toFixed(1), '13.0'); // "about 13 dB louder"
    assert.match(GUIDES.learn.tryThis[0], /12 × \(1 − 1\/4\) = 9 dB of gain reduction, so the output sits 3 dB over the threshold/);
    // …the same kind of sum as the check's first question (8 dB over at 4:1 →
    // '2 dB'), with other numbers, so no guide step hands over that answer
    assert.match(CHECKS, /input rises 8 dB above the threshold[\s\S]*?correct: '2 dB'/);
    for (const gd of Object.values(GUIDES)) assert.doesNotMatch(textOf(gd), /8 ÷ 4|8 dB over at 4:1|8 dB over leaves 2/);
    assert.match(GUIDES.check.tryThis[0], /SINE 440 Hz at THRESH −30 dB and drag RATIO from 2:1 to 20:1: GR grows from about 5 to 9 dB/);
    assert.match(GUIDES.explore.changes.join(' '), /At the start \(ATTACK 0\.5 ms FAST, RELEASE 30 ms\) GR PEAK reads 15\.0 dB\./);
    assert.doesNotMatch(textOf(GUIDES.explore), /at the start GR reads 0\.0/);
    assert.match(COMP, /label: 'THRESHOLD', short: 'THRESH'[\s\S]*?initial: -40,/);
    assert.match(COMP, /sources: \[SRC_BURST_1K, srcClick\(120\)/);
    // owner 2026-11-21: 'Build all 40' (collapsed-sections proposal): the LEARN block starts closed, so the guide says open it.
    assert.match(GUIDES.check.tryThis[1], /Open FORMULA \/ CONCEPT on LEARN, or long-press THRESH on EXPLORE/);
    assert.match(COMP, /short: 'THRESH', paramId: P\.thresholdDb, lessonKey: 'threshold',/);
    const checkText = [...SECTION_KEYS.map((k: string) => GUIDES.check[k].join(' ')), JSON.stringify((GUIDES.check as unknown as { intro: unknown }).intro)].join(' ');
    assert.doesNotMatch(checkText, /THRESH −10 dB|GR reads 0\.0|only acts above|nothing changes|2 dB over|slower attack|50 ms PUNCH|brings? the (whole )?(signal|level) back/);
  });
});

describe('5. wiring + the accuracy-chip decision', () => {
  it('the LabShell shell already takes a per-tab guide and the chip opt-out', () => {
    const shell = code('src/screens/lab/LabShell.tsx');
    assert.match(shell, /typeof guide === 'function' \? guide\(mode\)/);
    assert.match(shell, /accuracy = true,/);
  });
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
    assert.ok(COMP.includes(`${guideKey}: compressionScreenGuide,`), `config lacks ${guideKey}: compressionScreenGuide`);
    assert.ok(COMP.includes(`${accKey}: false,`), `config lacks ${accKey}: false`);
  });
  it('a CONCEPT lab: no mic, no real-world measurement — the GR is the engine’s own reduction on a built-in test source', () => {
    const fxs = code('src/screens/lab/FxLabScreen.tsx');
    const calls = new Set([...fxs.matchAll(/ApeDsp\.(\w+)/g)].map((m) => m[1]));
    for (const c of calls) assert.match(c, /^(gen|fx)[A-Z]\w*$|^(isAvailable|engineVersion|stereoSpreadAvailable)$/, `ApeDsp.${c} — not a generator/effects call`);
    assert.doesNotMatch(fxs, /useMicrophone|getUserMedia|AudioRecorder|requestRecordingPermissions|getFrame|getMeterFrame/);
  });
});

// ── D41 J4 (2026-11-01): the drawing runs the REAL click ─────────────────────
// The compressor drawing used fxAnim's 90 ms DRUM-HIT MODEL as its input, so at
// the opening settings its detector clamped ~14 dB while the live GR meter
// kicked ~5.5 dB. It now walks the generator's 5 ms ping on the engine's
// 48 kHz grid. This mirror copies the DynamicsFlow ping walk (columns, pre-roll,
// silence between pings) and checks it against the engine re-run above.
describe('6. the compressor drawing and the GR meter run the same click (D41 J4)', () => {
  const ANIM = code('src/screens/lab/fxAnim.tsx');
  it('source pins: the compressor asks for the ping; the gate and the limiter have their own flows', () => {
    assert.match(COMP, /signal: dynSignalOf\(src, true\),/);
    const gate = CFG.slice(CFG.indexOf('const gateConfig'), CFG.indexOf('export const GateLabScreen'));
    const lim = CFG.slice(CFG.indexOf('const limiterConfig'), CFG.indexOf('export const LimiterLabScreen'));
    // 2026-12-04: the gate draws in GateFlow (the real 5 ms click, as the compressor), not in DynamicsFlow.
    assert.match(gate, /signal: dynSignalOf\(src, true\),/);
    assert.match(ANIM, /if \(model\.mode === 'gate'\) \{\s*return \(\s*<GateFlow/);
    // 2026-12-04: the limiter draws in LimitFlow (the real 5 ms click too), not in DynamicsFlow.
    assert.match(lim, /signal: dynSignalOf\(src, true\),/);
    assert.match(ANIM, /if \(model\.mode === 'limiter'\) \{\s*return \(\s*<LimitFlow/);
    // Owner review 2026-12-01: the compressor draws in CompFlow (its hits are
    // always the ping); the gate / limiter flow has no ping at all.
    assert.match(ANIM, /if \(model\.mode === 'compressor'\) \{\s*return \(\s*<CompFlow/);
    assert.match(ANIM, /const ping = sigKind === 0;/);
    assert.doesNotMatch(ANIM.slice(ANIM.indexOf('function DynamicsFlow('), ANIM.indexOf('function CompFlow(')), /\bping\b|PING_/);
    // the ping = Generator.hpp GenMode::Click at −20 dBFS, on the 48 kHz grid
    assert.match(ANIM, /const PING_MS = 5;/);
    assert.match(ANIM, /const PING_DT = 1000 \/ 48000;/);
    assert.match(ANIM, /const PING_PEAK = Math\.pow\(10, DYN_PEAK_DB \/ 20\);/);
    assert.match(ANIM, /const DYN_PEAK_DB = -20;/);
    assert.match(ANIM, /const win = 0\.5 \* \(1 - Math\.cos\(\(2 \* Math\.PI \* u\) \/ PING_MS\)\);\s*return PING_PEAK \* win \* Math\.abs\(Math\.sin\(2 \* Math\.PI \* u\)\);/);
    // the walk: the engine's per-sample coefficients, its detector and law, silence between pings
    assert.match(ANIM, /const aAtkP = 1 - Math\.exp\(-PING_DT \/ atk\);\s*const aRelP = 1 - Math\.exp\(-PING_DT \/ rel\);/);
    assert.match(ANIM, /env \+= \(xp > env \? aAtkP : aRelP\) \* \(xp - env\);/);
    assert.match(ANIM, /g\.push\(\(env > thrLin \? Math\.exp\(-slope \* Math\.log\(env \/ thrLin\)\) : 1\) \* mkLin\);/);
    assert.match(ANIM, /env \*= Math\.exp\(-\(uEnd - u\) \/ relMs\);/);
    assert.match(ANIM, /: `5 ms CLICK · \$\{Math\.round\(60000 \/ periodMs\)\} BPM`/);
  });

  /** The ZOOMED click CompFlow draws on OUT (owner review 2026-12-01): its
   *  own functions, lifted from fxAnim and run, sample by sample. */
  const lift = (name: string): string => {
    const m = ANIM.match(new RegExp(`function ${name}\\([\\s\\S]*?\\n\\}\\n`));
    assert.ok(m, `${name} not found`);
    return m[0].replace(/\): (number|number\[\]) \{/, ') {').replace(/: number(?=[,)])/g, '').replace(/(const|let) (\w+): number\[\] =/g, '$1 $2 =');
  };
  const Z = new Function(
    [
      'const DYN_PEAK_DB = -20, PING_MS = 5, PING_DT = 1000 / 48000, PING_N = 240;',
      'const PING_PEAK = Math.pow(10, DYN_PEAK_DB / 20);',
      ...['dynPingAbs', 'dynPingStep', 'compClickGains'].map(lift),
      'return { abs: dynPingAbs, gains: compClickGains };',
    ].join('\n'),
  )() as { abs: (u: number) => number; gains: (thr: number, ratio: number, atk: number, rel: number, mk: number, period: number) => number[] };
  const zoomed = (thr: number, atk: number, ratio = 4, rel = 120) => {
    const g = Z.gains(thr, ratio, atk, rel, 0, 500);
    let dry = 0, wet = 0;
    g.forEach((gj, j) => { const x = Z.abs(j * PDT0); dry = Math.max(dry, x); wet = Math.max(wet, x * gj); });
    return { gr: -20 * Math.log10(Math.min(...g)), drop: 20 * Math.log10(dry / wet) };
  };
  const PDT0 = 1000 / FS;

  /** The DynamicsFlow OUT walk at a phone width: the detector's peak GR and
   *  the drawn spike's drop under the dotted outline (dB), CLICK 120. */
  const drawn = (thr: number, atk: number, ping: boolean, ratio = 4, rel = 120) => {
    const w = 358, stageX = w * 0.42, outX0 = stageX + 10, outX1 = w - 6, msPerPx = 900 / (outX1 - outX0), SUB = 4;
    const PEAK = 0.1, FLOOR = 10 ** (-52 / 20), DEC = 90, PMS = 5, PDT = 1000 / FS, PN = 240, periodMs = 500;
    const pingAbs = (u: number) => (u < PMS ? PEAK * 0.5 * (1 - Math.cos((2 * Math.PI * u) / PMS)) * Math.abs(Math.sin(2 * Math.PI * u)) : 0);
    const cols = Math.floor(outX1 - outX0), cw = (outX1 - outX0) / cols, dts = (cw * msPerPx) / SUB, dtc = dts * SUB;
    const thrLin = 10 ** (thr / 20), slope = 1 - 1 / ratio;
    const now = 3000.37, tOld = now - (outX1 - stageX) * msPerPx;
    const pre = Math.ceil(Math.min(2500, Math.max(periodMs, 5 * rel, 5 * atk, 200)) / dtc);
    const peaks: number[] = new Array(cols).fill(0), dry: number[] = new Array(cols).fill(0);
    let t = tOld - pre * dtc, tb = t - Math.floor(t / periodMs) * periodMs, xd = PEAK * Math.exp(-tb / DEC), env = 0, grMax = 0;
    const law = (c: number, x: number) => {
      const gr = env > thrLin ? slope * 20 * Math.log10(env / thrLin) : 0;
      if (c < 0) return;
      grMax = Math.max(grMax, gr);
      peaks[c] = Math.max(peaks[c], x * 10 ** (-gr / 20));
      dry[c] = Math.max(dry[c], x);
    };
    for (let k = 0; k < pre + cols * SUB; k++) {
      const coarse = k < pre, dt = coarse ? dtc : dts, c = coarse ? -1 : cols - 1 - Math.floor((k - pre) / SUB);
      if (ping) {
        let u = tb, rem = dt;
        while (rem > 1e-9) {
          if (u >= periodMs) u -= periodMs;
          if (u < PMS) {
            const uEnd = Math.min(u + rem, PMS);
            for (let j = Math.ceil(u / PDT - 1e-9); j < PN && j * PDT < uEnd - 1e-9; j++) {
              const x = pingAbs(j * PDT);
              env += (x > env ? 1 - Math.exp(-PDT / atk) : 1 - Math.exp(-PDT / rel)) * (x - env);
              law(c, x);
            }
            rem -= uEnd - u; u = uEnd;
          } else { const uEnd = Math.min(u + rem, periodMs); env *= Math.exp(-(uEnd - u) / rel); rem -= uEnd - u; u = uEnd; }
        }
      } else {
        const x = Math.max(xd, FLOOR);
        env += (x > env ? 1 - Math.exp(-dt / atk) : 1 - Math.exp(-dt / rel)) * (x - env);
        law(c, x);
      }
      t += dt; tb += dt;
      if (tb >= periodMs) { tb -= periodMs; xd = PEAK * Math.exp(-tb / DEC); } else xd *= Math.exp(-dt / DEC);
    }
    return { gr: grMax, drop: 20 * Math.log10(Math.max(...dry) / Math.max(...peaks)) };
  };
  /** The engine's own output: the click's peak in vs out over the last second. */
  const engineDrop = (thr: number, atk: number) => {
    const g = comp(thr, 4, atk, 120), src = click(120);
    let inPk = 0, outPk = 0;
    for (let i = 0; i < FS * 2; i++) {
      const x = src(i), gr = g(x);
      if (i >= FS) { inPk = Math.max(inPk, Math.abs(x)); outPk = Math.max(outPk, Math.abs(x) * 10 ** (-gr / 20)); }
    }
    return 20 * Math.log10(inPk / outPk);
  };

  it('the old drum-hit drawing clamped about 14 dB where the meter kicks about 5.5 (the bug)', () => {
    const old = drawn(-40, 5, false).gr;
    assert.ok(Math.abs(old - 14) < 1.5, `drum model ${old.toFixed(1)}`);
    assert.equal(Math.round(run(click(120), -40, 4, 5, 120, false).mx), 5);
  });
  const CASES: [string, number, number][] = [['the opening settings', -40, 5], ['0.5 ms FAST', -40, 0.5], ['50 ms PUNCH', -40, 25], ['THRESH −50', -50, 5], ['THRESH −30', -30, 5]];
  for (const [label, thr, atk] of CASES) {
    it(`${label}: the drawn detector's GR matches the meter's within 0.5 dB, and the zoomed click on OUT drops what the engine's output does`, () => {
      const d = zoomed(thr, atk);
      const meter = run(click(120), thr, 4, atk, 120, false).mx;
      assert.ok(Math.abs(d.gr - meter) <= 0.5, `drawn GR ${d.gr.toFixed(2)} vs meter ${meter.toFixed(2)}`);
      const e = engineDrop(thr, atk);
      assert.ok(Math.abs(d.drop - e) <= 0.5, `drawn drop ${d.drop.toFixed(2)} vs engine ${e.toFixed(2)}`);
    });
  }
  it('"about 3–5 dB": wherever the 50 ms poll lands after a kick, it reads between about 3 and 5.5 dB', () => {
    const g = comp(-40, 4, 5, 120), src = click(120);
    const gr: number[] = [];
    for (let i = 0; i < FS * 2; i++) { const v = g(src(i)); if (i >= FS) gr.push(v); }
    const peakAt = gr.indexOf(Math.max(...gr));
    // a poll every 50 ms: the first one after the peak lands 0–50 ms later
    const caught = Array.from({ length: 50 }, (_, ms) => gr[peakAt + Math.round((ms * FS) / 1000)]);
    assert.ok(Math.min(...caught) > 2.5 && Math.max(...caught) < 5.7, `poll reads ${Math.min(...caught).toFixed(1)}–${Math.max(...caught).toFixed(1)}`);
  });
  it('what the guide says the click does: its start passes whole at the opening, squeezed at 0.5 ms FAST, untouched at 50 ms PUNCH', () => {
    assert.ok(zoomed(-40, 5).drop < 2, 'the opening click drops about 1 dB at its loudest');
    assert.ok(zoomed(-40, 0.5).drop > 8, '0.5 ms FAST squeezes it');
    assert.ok(zoomed(-40, 25).drop < 0.05, '50 ms PUNCH leaves it untouched');
    // the start passes whole at ATTACK 5 ms: no gain change in its first 2 ms
    assert.ok(Z.gains(-40, 4, 5, 120, 0, 500).slice(0, 96).every((g) => g === 1));
    for (const gd of Object.values(GUIDES)) assert.doesNotMatch(textOf(gd), /DRUM-HIT|drawn hit still clamps|longer drawn hit/);
    assert.doesNotMatch(COMP, /its tail trails behind/);
  });
});

// ── The BURST (owner 2026-12-02: "in SPEED: only 0.5 ms FAST shows on the
// display"; picked "Yes, use BURST"). The 5 ms CLICK is over before a slower
// ATTACK acts. The engine's TONE BURST (Generator.hpp GenMode::Burst: a 1 kHz
// tone, Hann-windowed over 50 ms, every 250 ms) is long enough for every
// SPEED setting. fxAnim draws it through compBurstGrProfile; this re-runs the
// engine on it and checks the drawing and the guides against that.
describe('7. the BURST: every SPEED setting shows, and the drawing matches the engine', () => {
  const ANIM = code('src/screens/lab/fxAnim.tsx');
  // ONE burst every 3 s (owner 2026-12-02: "slow down the tempo", "1 every 3 s"): the screen
  // re-arms the engine's burst from silence each second, so it starts under
  // the generator's 10 ms fade-in (Generator.hpp renderInto env_), and is
  // OFF until the next one.
  const burst = (i: number) => {
    // run() measures its second second: the burst lands at its start (3 s apart, so the one before is long gone).
    const t = (i / FS + 2) % 3;
    const fade = t < 0.01 ? t / 0.01 : 1;
    return t < 0.05 ? 0.1 * fade * 0.5 * (1 - Math.cos((2 * Math.PI * t) / 0.05)) * Math.sin(2 * Math.PI * 1000 * t) : 0;
  };
  const lift = (name: string): string => {
    const m = ANIM.match(new RegExp(`function ${name}\\([\\s\\S]*?\\n\\}\\n`));
    assert.ok(m, `${name} not found`);
    return m[0].replace(/\): (number|number\[\]) \{/, ') {').replace(/: number(?=[,)])/g, '').replace(/: number\[\](?=[,)])/g, '').replace(/(const|let) (\w+): number\[\] =/g, '$1 $2 =');
  };
  const B = new Function(
    [
      // THE NOTE's constants as fxAnim declares them (pinned in 'source pins' below).
      'const DYN_PEAK_DB = -20, PING_DT = 1000 / 48000, BURST_ON_MS = 800, BURST_PERIOD_MS = 3000;',
      'const NOTE_FADE_IN_MS = 10, NOTE_STEP_MS = 15, NOTE_DROP_AT = 25, NOTE_HOLD_AT = 40, NOTE_FADE_AT = 500, NOTE_HELD_DB = -28, NOTE_DROP_STEP_DB = -8, NOTE_FADE_STEP_DB = -1.7;',
      'const PING_PEAK = Math.pow(10, DYN_PEAK_DB / 20);',
      ...['dynGrDb', 'noteStepped', 'burstEnv', 'compBurstGrProfile'].map(lift),
      'return { prof: compBurstGrProfile, env: burstEnv };',
    ].join('\n'),
  )() as { prof: (thr: number, ratio: number, atk: number, rel: number) => number[]; env: (u: number) => number };
  const drawnPeak = (thr: number, ratio: number, atk: number, rel: number) => Math.max(...B.prof(thr, ratio, atk, rel));
  // Owner 2026-12-03: "the waveform traveling by should have a real ADSR shape to it and not a square
  // on/sustain/off block moving across the screen"; told that a real ADSR makes GR PEAK read lower at a slow
  // ATTACK, picked "Real ADSR, true GR". The SOUND EVENT is one 1 kHz note, 0.8 s, one every 3 s: the screen starts
  // a sine, writes its level in 15 ms steps (paceEnv) and turns it off (paceOnMs).
  it('source pins: the SOUND EVENT opens the lab: one 1 kHz note with an ADSR shape, 0.8 s, one every 3 s, and the compressor draws it', async () => {
    assert.match(CFG, /const COMP_NOTE_ENV = compNoteSchedule\(\);\s*const SRC_BURST_1K = \{\s*label: 'SOUND EVENT 1 kHz',\s*short: 'EVENT',\s*gen: \{ mode: GEN_MODES\.sine, frequency: 1000, levelDb: COMP_SOURCE_PEAK_DB \+ COMP_NOTE_ENV\.startDb \},\s*(?:\/\/[^\n]*\n\s*)*paceMs: COMP_CYCLE_MS,\s*paceOnMs: COMP_NOTE_ENV\.offMs,\s*paceEnv: COMP_NOTE_ENV,\s*paceDry: \{ set: \[\{ paramId: P\.thresholdDb, value: 0 \}, \{ paramId: P\.makeupDb, value: 0 \}\], againAtMs: COMP_DRY_LEAD_MS \},\s*walkKey: 'burst',/);
    assert.match(COMP, /sources: \[SRC_BURST_1K, /);
    // the paced sine is the SOUND EVENT (its walk name), checked before any steady sine
    assert.match(CFG, /if \(ping && src\?\.walkKey === 'burst'\) return \{ kind: 'burst' \};\s*if \(g\?\.mode === GEN_MODES\.sine\) return \{ kind: 'steady' \};/);
    const SCREEN = code('src/screens/lab/FxLabScreen.tsx');
    assert.match(SCREEN, /const paceOnMs = sources\[sourceIdx\]\?\.paceOnMs \?\? PACE_OFF_MS;\s*const paceEnv = sources\[sourceIdx\]\?\.paceEnv;/);
    assert.match(SCREEN, /if \(paceRef\.current === token\) ApeDsp\.genSet\(\{ mode: GEN_MODES\.off \}\);\s*\}, paceOnMs\);/, 'OFF when the note is over');
    assert.match(SCREEN, /source: sources\[sourceIdx\]\.walkKey \?\? sourceKeyForGen\(sources\[sourceIdx\]\.gen\)/, 'the guide still knows it as the sound event');
    // the drawing's own copy of the note's shape
    assert.match(ANIM, /const BURST_ON_MS = 800;\s*const NOTE_FADE_IN_MS = 10;\s*const NOTE_STEP_MS = 15;\s*const NOTE_DROP_AT = 25;\s*const NOTE_HOLD_AT = 40;\s*const NOTE_FADE_AT = 500;\s*const NOTE_HELD_DB = -28;\s*const NOTE_DROP_STEP_DB = -8;\s*const NOTE_FADE_STEP_DB = -1\.7;/);
    assert.match(ANIM, /const BURST_PERIOD_MS = COMP_CYCLE_MS;/);
    assert.match(ANIM, /: burst \? '0\.8 s SOUND EVENT' :/);
    // …and the engine facts the shape is built on: a 10 ms fade-in on every start, a 15 ms glide on every level write
    const gen = read('modules/ape-dsp/ios/core/Generator.hpp');
    assert.match(gen, /const uint32_t n = static_cast<uint32_t>\(fs \* 0\.010\);/, 'the 10 ms fade-in');
    assert.match(gen, /constexpr double kGainRampSec = 0\.015;/, 'the 15 ms level glide');
    const N = await import('../src/screens/lab/compBurstGr.ts');
    assert.deepEqual([N.COMP_NOTE_ATTACK_MS, N.COMP_NOTE_DECAY_MS, N.COMP_NOTE_HOLD_MS, N.COMP_NOTE_FADE_MS, N.COMP_NOTE_MS], [25, 15, 460, 300, 800]);
    assert.deepEqual([N.COMP_NOTE_PEAK_DB, N.COMP_NOTE_HELD_DB, N.COMP_NOTE_START_DB, N.COMP_NOTE_STEP_MS, N.COMP_NOTE_ENGINE_FADE_MS], [-20, -28, -20, 15, 10]);
  });
  it('the note has a real ADSR shape, a transient and a body: a jump to the loud start, a quick drop to the held part, the held part, a fade', async () => {
    const { compNoteLevelDb: L, compNoteAmp } = await import('../src/screens/lab/compBurstGr.ts');
    const near = (u: number, db: number) => assert.ok(Math.abs(L(u) - db) < 0.05, `${u} ms: ${L(u).toFixed(2)} dBFS, expected ${db}`);
    assert.equal(compNoteAmp(-1), 0);
    assert.equal(compNoteAmp(800), 0);
    near(1, -40); near(5, -26); // the jump: the engine's 10 ms fade-in, a straight line in amplitude
    near(10, -20); near(24.9, -20); // the loud start (the peak), 15 ms
    near(40, -28); // the drop: 8 dB in 15 ms (one level step, a straight line in amplitude)
    near(300, -28); near(499, -28); // the held part
    near(575, -36.5); near(799.9, -62); // the fade, ending under the display's −60 dB floor
    // one peak only: it never rises again after the loud start
    for (let u = 25; u < 799; u++) assert.ok(L(u + 1) <= L(u) + 1e-9, `rises again at ${u} ms`);
    // THE TRANSIENT IS SHORT (owner 2026-12-03: "that way the 50 ms PUNCH setting shows the transient pass above and
    // then compress the signal after it"): the loud start is over 40 ms in, and the body stays 12 dB over THRESH −40.
    assert.ok(L(40) - -40 >= 12 - 1e-6 && L(499) - -40 >= 12 - 1e-6);
    // the drawing's copy (fxAnim burstEnv) is the same shape, sample for sample
    for (let u = -5; u <= 805; u += 0.5) assert.ok(Math.abs(B.env(u) - compNoteAmp(u)) < 1e-12, `${u} ms`);
  });
  it('the sound gets the same shape: the tone starts at its peak (the engine fades it in over 10 ms), then a level write every 15 ms on the drop and the fade, OFF at 0.8 s', async () => {
    const { compNoteSchedule, compNoteLevelDb: L } = await import('../src/screens/lab/compBurstGr.ts');
    const s = compNoteSchedule();
    assert.equal(s.startDb, 0, 'relative to the −20 dBFS peak');
    assert.equal(s.offMs, 800);
    assert.deepEqual(s.steps.slice(0, 3), [[25, -8], [500, -9.7], [515, -11.4]]);
    assert.deepEqual(s.steps[s.steps.length - 1], [785, -42]);
    assert.equal(s.steps.length, 1 + 20);
    // every write is the level the shape reaches 15 ms later
    for (const [at, db] of s.steps) assert.ok(Math.abs(L(at + 15 - 1e-6) - (-20 + db)) < 0.02, `${at} ms`);
    // writes are at least 15 ms apart (each glide ends before the next starts) and all inside the note
    for (let i = 1; i < s.steps.length; i++) assert.ok(s.steps[i][0] - s.steps[i - 1][0] >= 15);
    assert.ok(s.steps.every(([at]) => at < s.offMs));
    const SCREEN = code('src/screens/lab/FxLabScreen.tsx');
    assert.match(SCREEN, /shape = \(paceEnv\?\.steps \?\? \[\]\)\.map\(\(\[atMs, db\]\) =>\s*setTimeout\(\(\) => \{\s*if \(paceRef\.current === token\) ApeDsp\.genSet\(\{ levelDb: GEN_LEVEL_DB \+ db \}\);\s*\}, atMs\),\s*\);/);
    assert.match(SCREEN, /ApeDsp\.genSet\(paceEnv \? \{ mode: paceMode, levelDb: GEN_LEVEL_DB \+ paceEnv\.startDb \} : \{ mode: paceMode \}\);\s*shapeNote\(\);\s*silenceSoon\(\);/);
    // a note stopped mid-fade never leaves the generator quiet for the next source or lab
    assert.match(SCREEN, /for \(const t of shape\) clearTimeout\(t\);\s*(?:\/\/[^\n]*\n\s*)*if \(paceEnv\) ApeDsp\.genSet\(\{ levelDb: GEN_LEVEL_DB \}\);/);
  });
  // THE COMPRESSOR TRUTH SHEET (rulebook 59) ON A REAL NOTE: nothing until the level goes over THRESH; from there the
  // GR is smoothed in dB (ATTACK while it deepens, RELEASE while it climbs back). FULL GR is what THRESH and RATIO
  // call for at the loudest moment. The loud start is short, so a slower ATTACK lets it through.
  it('THE TRIGGER: the GR stays at 0 until the note goes over THRESH, and the ATTACK time begins there, at every SPEED setting', () => {
    for (const thr of [-50, -40, -30, -25]) {
      // the first ms the note is over THRESH
      let cross = -1;
      for (let m = 0; m < 800 && cross < 0; m++) if (B.env(m + 0.5) > Math.pow(10, thr / 20)) cross = m;
      assert.ok(cross >= 0 && cross <= 10, `THRESH ${thr}: over it ${cross} ms in`);
      for (const a of [0.5, 5, 50, 100]) {
        const p = B.prof(thr, 4, a, 30);
        for (let m = 0; m < cross; m++) assert.equal(p[m], 0, `THRESH ${thr}, ATTACK ${a}: GR before the crossing (${m} ms)`);
        assert.ok(p[cross] > 0, `THRESH ${thr}, ATTACK ${a}: the GR starts at the crossing`);
      }
    }
    // a note that never goes over THRESH is never turned down
    assert.ok(Math.max(...B.prof(-20, 4, 0.5, 30)) < 1e-6);
  });
  it('ATTACK on the note: GR PEAK 15.0 / 14.8 / 9.0 / 9.0 dB at 0.5 / 5 / 50 / 100 ms; the fastest reaches FULL GR, a slower one never passes it', () => {
    const peaks = [0.5, 5, 50, 100].map((a) => +drawnPeak(-40, 4, a, 30).toFixed(1));
    assert.deepEqual(peaks, [15, 14.8, 9, 9]);
    for (const [thr, r] of [[-40, 2], [-40, 8], [-40, 20], [-50, 4], [-30, 4]]) {
      const full = (-20 - thr) * (1 - 1 / r);
      assert.ok(Math.abs(drawnPeak(thr, r, 0.5, 30) - full) < 0.15, `${thr}/${r}:1 at 0.5 ms FAST reaches FULL GR`);
      const p = [0.5, 5, 50, 100].map((a) => drawnPeak(thr, r, a, 30));
      for (let i = 1; i < p.length; i++) assert.ok(p[i] < p[i - 1] && p[i] <= full, `${thr}/${r}:1: ${p}`);
    }
  });
  it('ATTACK is a speed: at the peak (20 ms in) FAST is at full depth, 5 ms nearly, PUNCH under half, 100 ms has barely begun', () => {
    const at20 = [0.5, 5, 50, 100].map((a) => +B.prof(-40, 4, a, 30)[20].toFixed(1));
    assert.ok(at20[0] > 14.9 && at20[1] > 12 && at20[2] > 3 && at20[2] < 7.5 && at20[3] < 2.5, String(at20));
    // the GR is deepest later the slower the ATTACK (it is still chasing what the level called for)
    const when = [0.5, 5, 50, 100].map((a) => { const p = B.prof(-40, 4, a, 30); return p.indexOf(Math.max(...p)); });
    for (let i = 1; i < when.length; i++) assert.ok(when[i] > when[i - 1], String(when));
  });
  // Owner 2026-12-03 (on a loud start of 70 ms and 10 dB): "i do not see much difference between ATTACK 25 ms and
  // 100 ms with 30 ms release ... im not seeing 100 ms (4x longer) look any different than 25 ms attack". That loud
  // start charged the GR up before the held part began (5.8 of 7.5 dB at 100 ms). Now it is 40 ms and 8 dB.
  it('ATTACK 100 ms LOOKS about four times as long as 25 ms: the GR is under half way when the held part begins, and takes about 0.2 s to settle', () => {
    const HELD_AT = 40;
    const plateau = 9; // the held part: 12 dB over THRESH −40 at 4:1
    const settle = (a: number) => { const p = B.prof(-40, 4, a, 30); let s = 0; for (let m = 0; m < 500; m++) if (Math.abs(p[m] - plateau) > 0.1 * plateau) s = m + 1; return s; };
    const atHeld = (a: number) => B.prof(-40, 4, a, 30)[HELD_AT];
    // 50 ms PUNCH: the loud start is through and the GR is already at the held part's depth
    assert.ok(atHeld(25) > plateau && settle(25) < 60, `25 ms: ${atHeld(25).toFixed(1)} dB when the held part begins, settled by ${settle(25)} ms`);
    // 100 ms: under half way there, so the held part comes out loud and sinks
    assert.ok(atHeld(100) < 0.5 * plateau, `100 ms: ${atHeld(100).toFixed(1)} dB of ${plateau} when the held part begins`);
    assert.ok(settle(100) > 190 && settle(100) < 230, `100 ms settles by ${settle(100)} ms`);
    assert.ok(settle(100) / settle(25) >= 4, `${settle(100)} ms against ${settle(25)} ms`);
    // on OUT: the held part starts over 4.5 dB louder at 100 ms than it ends up; at 25 ms it starts where it ends up
    assert.ok(plateau - atHeld(100) > 4.5 && Math.abs(plateau - atHeld(25)) < 1.5);
  });
  it('the JS copy the readouts use (compBurstGr.ts) is the drawing’s model, number for number', async () => {
    const { compBurstGrPeakDb, compFullGrDb } = await import('../src/screens/lab/compBurstGr.ts');
    for (const [thr, r, a, rel] of [[-40, 4, 0.5, 30], [-40, 4, 5, 30], [-40, 4, 25, 30], [-40, 4, 100, 30], [-40, 2, 5, 120], [-40, 20, 0.5, 500], [-50, 20, 25, 30], [-30, 4, 100, 500]]) {
      assert.ok(Math.abs(compBurstGrPeakDb(thr, r, a, rel) - drawnPeak(thr, r, a, rel)) < 1e-9, `${thr}/${r}:1/${a}/${rel}`);
    }
    assert.equal(+compFullGrDb(-40, 4).toFixed(6), 15);
  });
  // [MD:E5] THE KNOWN GAP UNTIL THE NEXT STORE BUILD: the phone's engine (Effects.hpp DynamicsEffect, `comp` above)
  // smooths the LEVEL, not the GR, so with sound on its measured GR on the same note reads a little differently
  // from the drawing (labeled MODEL, NOT MEASURED). When the native detector is changed (build queue E5), this
  // test changes with it: the engine must then read the drawing's numbers.
  it('today’s engine, on the same note, reads differently from the drawing (15.0 / 14.8 / 9.0 / 9.0) at a slower ATTACK', async () => {
    const { compNoteAmp } = await import('../src/screens/lab/compBurstGr.ts');
    const measured = (a: number) => {
      const g = comp(-40, 4, a, 30);
      let mx = 0;
      for (let i = 0; i < FS * 0.8; i++) {
        const t = i / FS;
        mx = Math.max(mx, g(compNoteAmp(t * 1000) * Math.sin(2 * Math.PI * 1000 * t)));
      }
      return +mx.toFixed(1);
    };
    const eng = [0.5, 5, 50, 100].map(measured);
    const drawn = [15, 14.8, 9, 9];
    assert.ok(Math.abs(eng[0] - drawn[0]) < 1, String(eng));
    for (let i = 1; i < eng.length; i++) assert.ok(eng[i] < eng[i - 1] && eng[i] < drawn[i], `the engine's level smoothing reads shallower at a slower ATTACK: ${eng}`);
    assert.deepEqual(eng, ENGINE_ON_NOTE);
  });
  it('the guides say it that way: GR PEAK 15.0 dB at the loud start, about 9 dB on the held part; at 50 ms PUNCH the loud start gets through', () => {
    assert.match(LESSON, /GR PEAK reads 15\.0 dB: the GR graph dips deepest at the loud start, so the loud start is turned down the most\. On OUT, the whole sound event is heard lower in volume, shown smaller than on IN\./);
    assert.match(LESSON, /The held part is 12 dB over and is turned down 9 dB\./);
    assert.match(LESSON, /At ATTACK 50 ms PUNCH, the loud start is shown tall on OUT: it sounds loud before compression begins\. At ATTACK 0\.5 ms FAST, the loud start is shown small on OUT: it is compressed almost immediately\./);
    // the trigger, in words (owner 2026-12-03: "attack time BEGINS then, once the threshold is passed")
    assert.match(LESSON, /The ATTACK time begins when the sound goes over THRESH\./);
    assert.match(LESSON, /The ATTACK time begins when the sound goes over the threshold, never before\./);
    assert.match(LESSON, /This compressor has a hard knee: nothing is turned down until the sound goes over THRESH\./);
    assert.match(COMP, /The GR graph stays at 0 dB, where nothing is turned down, until the sound goes over THRESH \(a hard knee\)\. Then the ATTACK time begins and the graph dips\./);
    assert.doesNotMatch(LESSON.slice(LESSON.indexOf('compression: {'), LESSON.indexOf('gate: {')), /14\.6|12\.7|8\.1 dB|slow motion/);
    assert.match(GUIDES.learn.tryThis[1], /ATTACK 0\.5 ms FAST turns the whole sound event down; 50 ms PUNCH lets its start through/);
    assert.match(GUIDES.explore.seeing.join(' '), /The 0\.8 s SOUND EVENT is a model: a note, loud at first, then fading\. THRESH is one line across IN and OUT\./);
    assert.match(GUIDES.explore.tryThis[2], /the loud start comes out about 13 dB louder and GR PEAK falls from 15\.0 to 9\.0 dB\. The held part stays turned down\./);
  });
  it('the live GR moves on the BURST: a 50 ms poll reads more than one value', () => {
    const polls = run(burst, -40, 4, 5, 120, false).polls.map((p) => +p.toFixed(1));
    assert.ok(new Set(polls).size > 1 && Math.max(...polls) > 3, `polls ${polls.join(', ')}`);
  });
});


// ── ONE BURST A SECOND, HELD STILL (owner 2026-12-02). First "Start RELEASE
// at 30 ms + burst shading" (the GR graph "makes no sense"), then: "get rid
// of this blue dot and flashing compressor pulse. Also slow down the tempo";
// picked "1 burst a second" and "Still close-up of one burst". The engine's
// burst repeats every 250 ms, so the screen paces it (FxLabScreen paceMs).
describe('8. one burst a second, held still: the pace, the close-up, RELEASE 30', () => {
  const ANIM = code('src/screens/lab/fxAnim.tsx');
  const SCREEN = code('src/screens/lab/FxLabScreen.tsx');
  const lift = (name: string): string => {
    const m = ANIM.match(new RegExp(`function ${name}\\([\\s\\S]*?\\n\\}\\n`));
    assert.ok(m, `${name} not found`);
    return m[0].replace(/\): (number|number\[\]) \{/, ') {').replace(/: number(?=[,)])/g, '').replace(/: number\[\](?=[,)])/g, '').replace(/(const|let) (\w+): number\[\] =/g, '$1 $2 =');
  };
  const B = new Function(
    [
      // THE NOTE's constants as fxAnim declares them (pinned in 'source pins' below).
      'const DYN_PEAK_DB = -20, PING_DT = 1000 / 48000, BURST_ON_MS = 800, BURST_PERIOD_MS = 3000;',
      'const NOTE_FADE_IN_MS = 10, NOTE_STEP_MS = 15, NOTE_DROP_AT = 25, NOTE_HOLD_AT = 40, NOTE_FADE_AT = 500, NOTE_HELD_DB = -28, NOTE_DROP_STEP_DB = -8, NOTE_FADE_STEP_DB = -1.7;',
      'const PING_PEAK = Math.pow(10, DYN_PEAK_DB / 20);',
      ...['dynGrDb', 'noteStepped', 'burstEnv', 'compBurstGrProfile'].map(lift),
      'return { prof: compBurstGrProfile, env: burstEnv };',
    ].join('\n'),
  )() as { prof: (thr: number, ratio: number, atk: number, rel: number) => number[]; env: (u: number) => number };
  it('the screen paces the burst: re-armed every paceMs, OFF once played, and no stale timer outlives a stop or a source pick', () => {
    assert.match(SCREEN, /export const PACE_OFF_MS = 70;/);
    assert.match(SCREEN, /const sound = \(\) => \{\s*ApeDsp\.genSet\(paceEnv \? \{ mode: paceMode, levelDb: GEN_LEVEL_DB \+ paceEnv\.startDb \} : \{ mode: paceMode \}\);\s*shapeNote\(\);\s*silenceSoon\(\);\s*\};/);
    // ONE CLOCK (owner 2026-12-05: "slowly the sound and the display shift sync"): every note from the anchor t0, never a repeating timer
    assert.match(SCREEN, /const t0 = performance\.now\(\);\s*setPaceAnchor\(anchorAtStart\(paceMs, t0\)\);/);
    assert.match(SCREEN, /const at = t0 \+ k \* paceMs;\s*id = setTimeout\(\(\) => \{\s*if \(paceRef\.current !== token\) return;\s*if \(paceDry\) \{\s*dryOn\(config\.fxId, paceDry\);\s*dryRef\.current = true;\s*\}\s*sound\(\);\s*soundAgain\(at\);\s*nextCycle\(\);\s*\}, Math\.max\(0, at - performance\.now\(\)\)\);/);
    assert.match(SCREEN, /\}, Math\.max\(0, cycleAt \+ paceDry\.againAtMs - performance\.now\(\)\)\);/, 'the compressed note from the same clock');
    const paceEffect = SCREEN.slice(SCREEN.indexOf('const t0 = performance.now();'), SCREEN.indexOf('paceEnv, paceDry, config.fxId]);'));
    assert.doesNotMatch(paceEffect, /setInterval/, 'no repeating timer: it drifts');
    assert.match(SCREEN, /if \(paceRef\.current === token\) ApeDsp\.genSet\(\{ mode: GEN_MODES\.off \}\);/);
    assert.match(SCREEN, /genRef\.current\+\+;\s*wantRef\.current = false;\s*paceRef\.current\+\+;/, 'stop');
    assert.match(SCREEN, /if \(i === sourceIdx\) return;\s*paceRef\.current\+\+;/, 'source pick');
    // OFF after the burst's 50 ms (and its 10 ms fade-out), well before the engine's own next burst at 250 ms.
    assert.ok(70 > 50 + 10 && 70 < 250);
  });
  it('MAKEUP never touches the dry note: only the note through the compressor gets it (owner 2026-12-05)', () => {
    // "Make up gain is affecting incoming signal. should only affect outgoing post compressor signal for user comparisson"
    assert.match(SCREEN, /function dryOn\(fxId: number, dry: NonNullable<FxSourceSpec\['paceDry'\]>\): void \{\s*for \(const d of dry\.set\) ApeDsp\.fxSet\(fxId, d\.paramId, d\.value\);/);
    assert.match(SCREEN, /function dryOff\(fxId: number, dry: NonNullable<FxSourceSpec\['paceDry'\]>, vals: Record<number, number>\): void \{\s*for \(const d of dry\.set\) ApeDsp\.fxSet\(fxId, d\.paramId, vals\[d\.paramId\]\);/);
    assert.match(SCREEN, /const heldDry = dryRef\.current && !!sources\[sourceIdx\]\?\.paceDry\?\.set\.some\(\(d\) => d\.paramId === paramId\);/, 'a MAKEUP moved during the dry note waits for the compressed one');
    assert.doesNotMatch(SCREEN, /paceDry\.paramId/);
  });
  it('the lab opens at RELEASE 30 ms: GR is back under 0.5 dB soon after the note fades under THRESH (about 0.65 s in), on every ATTACK; 120 and 500 ms take longer and still fit', () => {
    assert.match(COMP, /label: 'RELEASE', paramId: P\.releaseMs[\s\S]*?initial: 30,/);
    // the fade crosses THRESH −40 dB about 606 ms in
    for (const a of [0.5, 5, 50, 100]) {
      const back = B.prof(-40, 4, a, 30).findIndex((g, i) => i > 500 && g < 0.5);
      assert.ok(back > 606 && back < 700, `ATTACK ${a}: back under 0.5 dB at ${back} ms`);
    }
    // a slower RELEASE is still turning the sound down then: that is the RELEASE lesson
    assert.ok(B.prof(-40, 4, 0.5, 120)[700] > 1.5 && B.prof(-40, 4, 0.5, 500)[700] > 6);
    // …and it keeps the HELD PART turned down more than its own level calls for (9 dB): 9.0 / 9.1 / 11.4 dB
    assert.deepEqual([30, 120, 500].map((r) => +B.prof(-40, 4, 0.5, r)[495].toFixed(1)), [9, 9.1, 11.4]);
    // …and the slowest one is back under 0.5 dB inside the drawing's fixed span (rule 60)
    assert.match(ANIM, /const COMP_BURST_SPAN_MS = COMP_OUT_SPAN_MS;/);
    const span = Number(read('src/screens/lab/compBurstGr.ts').match(/export const COMP_OUT_SPAN_MS = (\d+);/)?.[1]);
    assert.ok(B.prof(-40, 4, 0.5, 500)[span - 1] < 0.5, String(span));
  });
  // …then (owner 2026-12-02: the still close-up read as "an alternate view of
  // the amber version"; picked "The burst travels through"): each sound event
  // slides IN, through COMP, OUT, in time with the sound.
  // …then (owner 2026-12-05: "the sound has an immediate fade, but the image shows a sustain portion before
  // starting the release stage"; picked "NOW bar sweeps the note"): each note is drawn WHOLE and still, on IN as it
  // is and on OUT as it comes out, on one time scale, and a white NOW line sweeps it in time with the sound.
  it('the whole note, still, with a white NOW line at the moment heard: IN on the dry play, OUT and the GR graph on the compressed play', () => {
    assert.match(ANIM, /const BURST_PERIOD_MS = COMP_CYCLE_MS;/);
    assert.match(ANIM, /compNoteStill\(p, inX0, inX1, sPx, A, mid, null, 0\);/, 'IN: the note as it is');
    assert.match(ANIM, /compNoteStill\(p, outX0, outX1, sPx, A, mid, burstProf\.value, mkG\.value\);/, 'OUT: as it comes out, same scale');
    assert.match(ANIM, /const b0 = \(c \* cw\) \/ sPx;\s*const d = burstGrAt\(prof, b0, b0 \+ cw \/ sPx\);/, 'the GR graph: the whole GR under OUT');
    assert.match(ANIM, /useHitGrid\(clock, periodMs, signal\?\.kind === 'hits' \|\| burst \? clickAnchor : undefined\)/, 'in time with the sound');
    assert.match(SCREEN, /setPaceAnchor\(anchorAtStart\(paceMs, t0\)\);/);
    assert.match(SCREEN, /clickAnchor=\{paceMs \? \(running \? paceAnchor : undefined\) :/);
    assert.match(ANIM, /const x = compNowX\(u, inX0, outX0, sPx, burstWinMs\);\s*p\.moveTo\(x, COMP_TOP_ROW\);/);
    assert.match(ANIM, /<Path path=\{burstNow\} color=\{NOW_LINE\} style="stroke" strokeWidth=\{2\} \/>/);
    assert.match(ANIM, /<Path path=\{burstNowGr\} color=\{NOW_LINE\}/);
    assert.match(ANIM, /const NOW_LINE = '#ffffff';/);
    const lead = 1800;
    const nowIn = new Function(`const BURST_ON_MS = 800;\n${lift('compNowIn')}\nreturn compNowIn;`)() as (u: number) => number;
    const nowOut = new Function(`const COMP_DRY_LEAD_MS = ${lead};\n${lift('compNowOut')}\nreturn compNowOut;`)() as (u: number, w: number) => number;
    // IN: the dry play, 0 to 0.8 s of the cycle, exactly as the sound (FxLabScreen starts it at the cycle's start)
    assert.equal(nowIn(0), 0);
    assert.equal(nowIn(500), 500);
    assert.equal(nowIn(800), -1, 'no NOW on IN once the dry note has ended');
    // OUT: the play through the compressor, from COMP_DRY_LEAD_MS (FxLabScreen's paceDry.againAtMs), across the window
    assert.equal(nowOut(lead - 1, 2200), -1);
    assert.equal(nowOut(lead, 2200), 0);
    assert.equal(nowOut(lead + 500, 2200), 500);
    assert.equal(nowOut(lead + 2200, 2200), -1);
    assert.match(read('src/screens/lab/fxLabConfigs.tsx'), /paceDry: \{ set: \[\{ paramId: P\.thresholdDb, value: 0 \}, \{ paramId: P\.makeupDb, value: 0 \}\], againAtMs: COMP_DRY_LEAD_MS \}/);
    // the cycle (owner 2026-12-05, one steady speed): the lead, then OUT's 2.2 s; the next note as the line ends
    const G = read('src/screens/lab/compBurstGr.ts');
    assert.match(G, /export const COMP_DRY_LEAD_MS = 1800;\s*export const COMP_OUT_SPAN_MS = 2200;\s*export const COMP_CYCLE_MS = COMP_DRY_LEAD_MS \+ COMP_OUT_SPAN_MS;/);
    assert.match(ANIM, /const p = Skia\.Path(?:Builder)?\.Make\(\);\s*(?:\/\/[^\n]*\n\s*)*if \(burst \|\| ping\) return p(?:\.build\(\))?;\s*const now = hitNowMs/, 'no level NOW bars on the burst (its own white line), nor on the CLICK');
    assert.match(ANIM, /const glow = useDerivedValue\(\(\) => \(burst \|\| ping \? 0 :/, 'COMP never flashes: dark on the BURST and the CLICK');
    assert.doesNotMatch(ANIM, /beatEnv|compBurstTape|compInFront|compOutFront/);
  });
  it('the white NOW line never leaves the screen and never changes speed: one sweep, IN to COMP to OUT (owner 2026-12-05)', () => {
    // "make sure the line never speeds up or slows down and is consitent speed across screen"
    const lead = 1800, win = 2200, cycle = lead + win;
    const x = new Function(`const COMP_DRY_LEAD_MS = ${lead};
${lift('compNowX')}
return compNowX;`)() as (u: number, i: number, o: number, s: number, w: number) => number;
    const stage = new Function(`const COMP_DRY_LEAD_MS = ${lead}, COMP_BURST_SPAN_MS = ${win};
${lift('compBurstStageX')}
return compBurstStageX;`)() as (w: number) => number;
    for (const w of [300, 360, 390, 430, 600, 800]) {
      // the display's own layout on the SOUND EVENT: IN from 6, OUT from the COMP bar + 10 to w − 6
      const st = stage(w);
      const inX0 = 6, outX0 = st + 10, outX1 = w - 6, sPx = (outX1 - outX0) / win;
      const at = (u: number) => x(u, inX0, outX0, sPx, win);
      assert.ok(Math.abs(st - w * 0.42) < w * 0.04, `the COMP bar stays about where it was (${w})`);
      assert.equal(at(0), inX0, "starts at IN's left edge with the dry note");
      assert.ok(Math.abs(at(lead) - outX0) < 1e-9, 'at OUT the moment the note plays through the compressor');
      assert.ok(Math.abs(at(cycle - 1e-6) - outX1) < 1e-3, "at OUT's right edge as the next note starts");
      // one speed everywhere: every 10 ms step moves the same distance, on IN, over COMP, on OUT
      for (let u = 10; u < cycle; u += 10) assert.ok(Math.abs(at(u) - at(u - 10) - 10 * sPx) < 1e-9, `steady at ${u} ms (${w})`);
    }
    // the GR graph's line: always drawn too
    assert.match(ANIM, /const x = gx0 \+ \(t >= 0 \? t : u < COMP_DRY_LEAD_MS \? 0 : burstWinMs\) \* sPx;\s*p\.moveTo\(x, COMP_GR_Y0\);/);
    assert.match(ANIM, /const stageX = isBurst \? compBurstStageX\(w\) : w \* STAGE_FRAC;/);
    assert.match(ANIM, /stageAt=\{stageX\}/);
    assert.match(ANIM, /const stageX = stageAt \?\? w \* STAGE_FRAC;/);
  });
  it('the still note is drawn left to right in time: the loud start first, then the held part, then the fade', () => {
    const untype = (src: string) => src.replace(/: SkPathT/g, '').replace(/: number\[\] \| null/g, '').replace(/: number(?=[,\n)])/g, '').replace(/\): void \{/, ') {');
    const still = new Function('burstEnv', 'compLevelFrac', `const BURST_ON_MS = 800;\n${untype(lift('compNoteStill'))}\nreturn compNoteStill;`)(
      (u: number) => (u < 40 ? 0.1 : u < 500 ? 0.04 : u < 800 ? 0.04 * (1 - (u - 500) / 300) : 0),
      (a: number) => a,
    ) as (p: unknown, x0: number, x1: number, s: number, A: number, mid: number, prof: number[] | null, mk: number) => void;
    const cols: [number, number][] = [];
    let x = 0;
    const p = { moveTo: (px: number, py: number) => { x = px; void py; }, lineTo: (_px: number, py: number) => cols.push([x, py]) };
    still(p, 0, 400, 0.25, 1, 0, null, 0); // 0.25 px per ms: the 0.8 s note is 200 px
    const at = (px: number) => cols.find(([cx]) => Math.abs(cx - px) < 0.6)![1];
    assert.ok(at(5.5) > at(50.5), 'loud start (left) taller than the held part');
    assert.ok(at(150.5) > at(195.5), 'the fade at the right');
    assert.ok(Math.max(...cols.map(([cx]) => cx)) < 200, 'nothing after the note');
  });
  // The display said "SLOW MOTION" while 2.2 s of time crossed OUT in under 2 s: not true, so the words are gone
  // (2026-12-03). The label names the sound event and its real length.
  it('the drawing names the sound event and its length, and no learner line says "slow motion"', () => {
    assert.match(ANIM, /: burst \? '0\.8 s SOUND EVENT' :/);
    assert.doesNotMatch(ANIM.slice(ANIM.indexOf('function CompFlow('), ANIM.indexOf('const DIST_TAB_N')), /SLOW MOTION/);
    for (const g of [GUIDES.explore, GUIDES.learn, GUIDES.check]) for (const line of [...g.seeing, ...g.control, ...g.changes, ...g.teaches, ...g.tryThis]) assert.doesNotMatch(line, /slow motion/i, line);
    assert.doesNotMatch(COMP, /slow motion/i);
  });
});
