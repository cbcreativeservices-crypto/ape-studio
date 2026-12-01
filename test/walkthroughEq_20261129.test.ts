/**
 * Guided walkthrough — WAVE 1 batch B, the EQUALIZER lab's EXPLORE walk
 * (src/screens/lab/walks/eqWalk.ts), pinned to the builder guide's Part 2H,
 * its batch-B addendum and docs/walkthrough/CALLOUT_RULEBOOK.md, on the
 * approved Reverb and Flanger walks.
 *
 *   0. the page, read from the source (fxLabConfigs eqConfig): the controls,
 *      their walk names, the readouts, every value each can reach;
 *   1. content: the Try steps are content.ts's EQ steps word for word; every
 *      anchor is real; every done value is a real chip value or inside the
 *      slider; the settings a DO names are its done targets;
 *   2. budgets and wording; the glass boxes as measured on the display;
 *   3. H7 / rule 16: one card per control in dock order, the FREQ key and its
 *      slider ONE card, no two cards in a row asking the same thing;
 *   4. rule 6: control → readout → the part of the display it changes;
 *   5. rule 27: every short form written out where it first appears
 *      (Q = quality factor, the band's width; dB = decibels);
 *   6. rule 20: tap targets, in the words' order, real anchors; the pulse order;
 *   7. rule 13: every quoted setting is a label drawn on the page, exactly
 *      (the GAIN chips print an ASCII hyphen: "-6 dB");
 *   8. rules 15 / 29 / 31: what each NOTICE needs, asked first as "First, …";
 *   9. rule 19: the done lines;
 *  10. the whole walk, run start to end as a newcomer would, with the slider
 *      judged on release (rule 28), the sequences in order and the listening
 *      steps waiting on NEXT;
 *  11. rule 10: the card never covers what it points at, at 375x667 and
 *      375x812 (the page measured in the preview, 2026-11-30);
 *  12. the owner-approved content.ts rewrites (2026-11-30), pinned so the
 *      words and the wiring change together;
 *  13. the opening card calms (rule 2).
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('.') && !/\.[cm]?[jt]sx?$/.test(specifier)) {
      const candidate = new URL(specifier + '.ts', context.parentURL);
      if (existsSync(fileURLToPath(candidate))) return { url: candidate.href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const ROOT = process.cwd();
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
/** Source with comments stripped — a name in a comment proves nothing. */
const code = (p: string) => read(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');

const { EQ_WALK } = await import('../src/screens/lab/walks/eqWalk.ts');
const { fxWalkFor } = await import('../src/screens/lab/fxWalks.ts');
const { LAB_LESSONS } = await import('../src/features/lab/guidedLessons/content.ts');
const E = await import('../src/features/lab/walkthrough/evaluate.ts');
const F = await import('../src/features/lab/walkthrough/flow.ts');
const T = await import('../src/features/lab/walkthrough/types.ts');
const RQ = await import('../src/features/lab/walkthrough/requires.ts');
const TT = await import('../src/features/lab/walkthrough/tapTargets.ts');
const SP = await import('../src/features/lab/walkthrough/spots.ts');
const LY = await import('../src/features/lab/walkthrough/layout.ts');
const TO = await import('../src/features/lab/walkthrough/touch.ts');
const SG = await import('../src/features/lab/walkthrough/segue.ts');
const ST = await import('../src/features/lab/screenGuide/types.ts');
const EC = await import('../src/screens/lab/fxEqCurve.ts');

assert.ok(EQ_WALK, 'the EQ walk is defined');
const walk = EQ_WALK!;
type Walk = NonNullable<typeof EQ_WALK>;
type Step = Walk['steps'][number];
type Rule = NonNullable<Step['done']>;
const lower = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');
const asList = <X,>(a: X | X[] | undefined): X[] => (a == null ? [] : Array.isArray(a) ? a : [a]);
const step = (id: string) => walk.steps.find((s) => s.id === id)!;

const CONFIGS = code('src/screens/lab/fxLabConfigs.tsx');
const EQ = CONFIGS.slice(CONFIGS.indexOf('const eqConfig: FxLabConfig = {'), CONFIGS.indexOf('export const EqLabScreen'));

/** EQ_BAND_TYPES (modules/ape-dsp/index.ts). */
const TYPE = { peak: 1, lowShelf: 2, highShelf: 3, lowPass: 4, highPass: 5 } as const;
/** The page's values as a newcomer finds them (the config's `initial`s, PINK NOISE). */
const START = { playing: false, source: 'pink', tempo: 0, freq: 1000, type: TYPE.peak, gain: 6, q: 1.4 };
/** What each control can reach, read from the source (section 0 pins it). */
const REACH: Record<string, { min: number; max: number } | number[]> = {
  freq: { min: 100, max: 8000 },
  type: [1, 2, 3, 4, 5],
  gain: [-12, -6, 0, 6, 12],
  q: [0.7, 1.4, 4, 8],
};
/** The dock, in order, by walk name. */
const DOCK = ['freq', 'type', 'gain', 'q', 'src'];
const BEZEL = ['type', 'freq', 'gain', 'q'];
const SOURCES = ['pink', 'sine', 'white'];

describe('0. the page, read from the source', () => {
  it('the EQ controls by walk name, the dock, the readouts (FxLabScreen fxWalkName, BezelReadouts cellName)', () => {
    const params = [...EQ.matchAll(/label: '([^']+)'(?:, short: '([^']+)')?, paramId: EQ_/g)].map((m) => lower(m[2] ?? m[1]));
    assert.deepEqual(params, ['freq', 'type', 'gain', 'q']);
    assert.doesNotMatch(EQ, /dockGroups/, 'no group keys: every control is its own key');
    assert.equal((EQ.match(/fader: \{/g) ?? []).length, 1, 'FREQ is the only fader: the lane always holds it');
    assert.match(EQ, /\{ k: 'TYPE', paramId: EQ_TYPE[^}]*\},\s*\{ k: 'FREQ', paramId: EQ_FREQ[^}]*\},\s*\{ k: 'GAIN', paramId: EQ_GAIN[^}]*\},\s*\{ k: 'Q', paramId: EQ_Q/);
    assert.match(code('src/screens/lab/rack/BezelReadouts.tsx'), /const cellName = it\.k\.toLowerCase\(\)\.replace\(\/\[\^a-z0-9\]\+\/g, ''\);/);
  });
  it('every value a control reaches, as the walk relies on it', () => {
    assert.match(EQ, /fader: \{\s*min: 100, max: 8000, log: true, snap: Math\.round,/);
    assert.match(EQ, /initial: 1000,/);
    assert.match(EQ, /\{ label: 'PEAK \(BELL\)', value: EQ_BAND_TYPES\.peak,[\s\S]*\{ label: 'LOW SHELF', value: EQ_BAND_TYPES\.lowShelf,[\s\S]*\{ label: 'HIGH SHELF', value: EQ_BAND_TYPES\.highShelf,[\s\S]*\{ label: 'HIGH-PASS', value: EQ_BAND_TYPES\.highPass,[\s\S]*\{ label: 'LOW-PASS', value: EQ_BAND_TYPES\.lowPass,[\s\S]*initial: EQ_BAND_TYPES\.peak,/);
    assert.match(EQ, /choices: \[-12, -6, 0, 6, 12\]\.map\(\(g\) => \(\{ label: `\$\{g > 0 \? '\+' : ''\}\$\{g\} dB`, value: g \}\)\),\s*initial: 6,/);
    assert.match(EQ, /\{ label: '0\.7 WIDE', value: 0\.7 \},\s*\{ label: '1\.4', value: 1\.4 \},\s*\{ label: '4', value: 4 \},\s*\{ label: '8 NARROW', value: 8 \},\s*\],\s*initial: 1\.4,/);
    assert.match(EQ, /sources: \[SRC_PINK, srcSine\(440\), SRC_WHITE\],/);
    const dsp = read('modules/ape-dsp/index.ts');
    assert.match(dsp, /export const EQ_BAND_TYPES = \{\s*off: 0,\s*peak: 1,\s*lowShelf: 2,\s*highShelf: 3,\s*lowPass: 4,\s*highPass: 5,/);
  });
  it('a pass filter LOCKS GAIN (and the high-pass Q): such a key opens no row of settings', () => {
    assert.match(EQ, /if \(id === EQ_GAIN && pass\) return 'a pass filter has no gain/);
    assert.match(EQ, /if \(id === EQ_Q && v\[EQ_TYPE\] === EQ_BAND_TYPES\.highPass\) return/);
    const rack = code('src/screens/lab/rack/RackUnit.tsx');
    assert.match(rack, /if \(p\.kind === 'options' && p\.locked\) \{[\s\S]*?value=\{p\.lockedValue \?\? 'LOCKED'\}[\s\S]*?onPress=\{\(\) => setLockedNoteId/);
  });
  it('the walk is the EQ lab’s (registered in fxWalks.ts)', () => {
    assert.equal(fxWalkFor('eq'), walk);
    assert.equal(walk.id, 'eq.explore');
    assert.equal(walk.title, 'EQUALIZER LAB');
  });
});

/** Every anchor the EQ page registers. */
function validAnchors(): Set<string> {
  const s = new Set<string>(['display', 'readouts', 'dock', 'lane', 'tray', 'play']);
  for (const k of DOCK) {
    s.add(`key:${k}`);
    s.add(`lane:${k}`);
  }
  for (const b of BEZEL) s.add(`bezel:${b}`);
  for (const g of Object.keys(walk.glass ?? {})) s.add(`glass:${g}`);
  const screen = code('src/screens/lab/FxLabScreen.tsx');
  for (const m of screen.matchAll(/<WalkAnchor id="(well:[A-Za-z]+)"/g)) s.add(m[1]);
  return s;
}
/** …plus what a tap target may name: each options tray's choices, the big button, the ⓘ. */
function tapAnchors(): Set<string> {
  const s = validAnchors();
  for (const k of ['type', 'gain', 'q', 'src']) s.add(`chip:${k}`);
  s.add('guideMe');
  s.add('info');
  return s;
}

describe('1. content (Part 2D)', () => {
  const src = LAB_LESSONS.eq.steps ?? [];
  it('the Try steps are content.ts’s EQ steps, word for word, each with its own id', () => {
    assert.equal(walk.steps.length, src.length);
    assert.equal(walk.steps.length, 5);
    walk.steps.forEach((s: Step, i: number) => {
      assert.equal(s.do, src[i].walkDo ?? src[i].do);
      assert.equal(s.notice, src[i].notice);
      assert.equal(s.why, src[i].why);
      assert.equal(!!s.needsSound, !!src[i].needsSound, s.id);
    });
    const ids = walk.steps.map((s: Step) => s.id);
    assert.deepEqual(ids, ['eq.narrow', 'eq.listen', 'eq.sweep', 'eq.boostcut', 'eq.highpass']);
    assert.equal(new Set(ids).size, ids.length);
  });
  it('every anchor names a real key, readout or spot on this page', () => {
    const ok = validAnchors();
    for (const s of walk.steps) for (const a of [...asList(s.anchor), ...asList(s.noticeAnchor)]) assert.ok(ok.has(a), `${s.id}: ${a}`);
    for (const c of walk.tour) for (const a of [...asList(c.anchor), ...(c.introduces ?? [])]) assert.ok(ok.has(a), `${c.id}: ${a}`);
    for (const a of walk.introduces) assert.ok(ok.has(a), a);
  });
  it('every DO step has a done rule; every target is a real chip value or inside the slider; "near" only on the slider', () => {
    const rules = [...walk.steps.flatMap((s) => [F.stepRule(s) as Rule, ...(s.keep ?? []).map((k) => k.rule)])];
    for (const s of walk.steps) assert.ok(s.done, `${s.id}: a DO with no done rule`);
    for (const rule of rules) {
      for (const r of E.ruleLeaves(rule)) {
        if ('state' in r) {
          assert.ok(['playing', 'source'].includes(r.state), r.state);
          if (r.state === 'source') assert.ok(SOURCES.includes(String(r.eq)), String(r.eq));
          continue;
        }
        assert.ok('param' in r, 'unknown rule');
        const reach = REACH[r.param];
        assert.ok(reach, `${r.param} is not a control on this page`);
        const vals = (['eq', 'near', 'min', 'max', 'show'] as const).map((k) => (r as Record<string, unknown>)[k]).filter((v): v is number => typeof v === 'number');
        for (const v of vals) {
          if (Array.isArray(reach)) {
            if ('eq' in r || ('show' in r && (r as { show?: number }).show === v)) assert.ok(reach.includes(v), `${r.param} ${v} is not a choice`);
            else assert.ok(v >= Math.min(...reach) && v <= Math.max(...reach), `${r.param} ${v} outside the choices`);
          } else assert.ok(v >= reach.min && v <= reach.max, `${r.param} ${v} outside ${reach.min}–${reach.max}`);
        }
        if ('near' in r) assert.equal(r.param, 'freq', '"near" is for the slider; a choice key is exact (rule 18)');
      }
    }
  });
  it('the slider ends are reachable a hair inside ±4 % (hold − / + lands on 100 Hz and 8,000 Hz; a drag to the end clamps there)', () => {
    const seq = E.ruleLeaves(step('eq.sweep').done as Rule).filter((r: Rule) => 'param' in r && r.param === 'freq');
    assert.deepEqual(seq, [{ param: 'freq', max: 104, show: 100 }, { param: 'freq', min: 7700, show: 8000 }]);
    assert.ok(104 <= 100 * 1.04 + 1e-9 && 7700 >= 8000 * 0.96 - 1e-9, 'inside the house ±4 %');
  });
  it('the settings a DO names are its done targets (8 NARROW, PINK NOISE, 0.7 WIDE, +6 dB and -6 dB, HIGH-PASS)', () => {
    const targets = (s: Step) => E.ruleLeaves(s.done as Rule).flatMap((r: Rule) => (['eq', 'near', 'show'] as const).map((k) => (r as Record<string, unknown>)[k]));
    const has = (id: string, v: unknown) => targets(step(id)).some((t: unknown) => t === v);
    assert.ok(has('eq.narrow', 8) && has('eq.narrow', TYPE.peak));
    assert.ok(has('eq.listen', 'pink') && has('eq.listen', 8) && has('eq.listen', 0.7));
    assert.ok(has('eq.sweep', 100) && has('eq.sweep', 8000));
    assert.ok(has('eq.boostcut', 6) && has('eq.boostcut', -6));
    assert.ok(has('eq.highpass', TYPE.highPass));
  });
  it('the listening steps (2, 3, 4) wait on NEXT; the others count on what the student does (rule 18)', () => {
    assert.deepEqual(walk.steps.map((s) => !!s.needsSound), [false, true, true, true, false]);
  });
});

describe('2. budgets and wording', () => {
  it('Tour lines and the end line fit WALK_BUDGET; the steps fit theirs', () => {
    for (const c of walk.tour) assert.ok(c.line.length <= T.WALK_BUDGET.tourLine, `${c.id} ${c.line.length}`);
    assert.ok(walk.freePlay.length <= T.WALK_BUDGET.tourLine);
    for (const s of walk.steps) {
      assert.ok(s.do.length <= T.WALK_BUDGET.do, s.id);
      assert.ok(s.notice.length <= T.WALK_BUDGET.notice, s.id);
      assert.ok(s.why.length <= T.WALK_BUDGET.why, s.id);
    }
  });
  it('house copy: no "N of total", no "your …", American spelling, "suggest" never "recommend", no "adjust" / "play with"', () => {
    const all = [walk.walkIntro!.learn, walk.walkIntro!.next, ...walk.tour.map((c) => c.line), walk.freePlay, ...walk.steps.flatMap((s) => [s.doneLine ?? '', ...(s.requires ?? []).map((r) => r.restore), ...(s.keep ?? []).map((k) => k.hint)]), ...walk.tour.flatMap((c) => (c.requires ?? []).map((r) => r.restore))];
    for (const t of all) {
      assert.doesNotMatch(t, /\b\d+\s+of\s+\d+\b/, t);
      assert.doesNotMatch(t, /\byour\b/i, t);
      assert.doesNotMatch(t, /\bcolour|\bgrey\b|\bcentre|\bbehaviour|\bmetre\b/i, t);
      assert.doesNotMatch(t, /\brecommend/i, t);
      assert.doesNotMatch(t, /\badjust\b|\bplay with\b/i, t);
    }
  });
  it('glass boxes: inside the display; IN and OUT on the wave box either side of the green EQ bar; the curve and its dots on the EQ CURVE strip', () => {
    const g = walk.glass!;
    for (const [k, b] of Object.entries(g) as [string, { x: number; y: number; w: number; h: number }][]) {
      assert.ok(b.x >= 0 && b.y >= 0 && b.w > 0 && b.h > 0 && b.x + b.w <= 1.0001 && b.y + b.h <= 1.0001, k);
    }
    // Measured 2026-12-01 at 375x812 on the M glass (the labeled strip): glass
    // [11,115,353,194]; the wave canvas [11,127,353,71], the EQ CURVE strip
    // [11,201,353,92]; the bar's body at STAGE_FRAC 0.42 ± 6 pt.
    const glass = { x: 11, y: 115, w: 353, h: 194 };
    const wave = { y0: (127 - glass.y) / glass.h, y1: (127 + 71 - glass.y) / glass.h };
    const strip = { y0: (201 - glass.y) / glass.h, y1: (201 + 92 - glass.y) / glass.h };
    const bar = { x0: (11 + 0.42 * 353 - 6 - glass.x) / glass.w, x1: (11 + 0.42 * 353 + 6 - glass.x) / glass.w };
    assert.ok(g.in.x + g.in.w <= bar.x0, 'IN stops before the bar');
    assert.ok(g.out.x >= bar.x1 && g.out.x <= bar.x1 + 0.01, 'OUT starts just right of the bar');
    for (const k of ['in', 'out']) assert.ok(g[k].y <= wave.y0 + 0.002 && g[k].y + g[k].h >= wave.y1 - 0.003 && g[k].y + g[k].h <= strip.y0, `${k}: the wave box, not the strip`);
    assert.ok(g.curve.y <= strip.y0 + 0.002 && g.curve.y >= wave.y1 && g.curve.y + g.curve.h >= strip.y1 - 0.003, 'the curve box holds the strip');
    // The dot sits at eqCurveX on the strip's plot (x0 = EQ_GUT 58, x1 = w − 12
    // of the 353 pt scene; plot rows EQ_PT 17 to EQ_PB 60 of the strip).
    for (const [k, f] of [['dot1k', 1000]] as const) {
      const x = (11 + EC.eqCurveX(f, 58, 353 - 12) - glass.x) / glass.w;
      assert.ok(Math.abs(g[k].x + g[k].w / 2 - x) < 0.01, `${k} centred on its dot (${x.toFixed(3)})`);
      assert.ok(Math.abs(g[k].y - (201 + 17 - glass.y) / glass.h) < 0.005 && Math.abs(g[k].h - 43 / glass.h) < 0.005, `${k}: the plot's height`);
    }
    const fx = read('src/screens/lab/fxAnim.tsx');
    assert.match(fx, /const FLOW_H = 118;/);
    assert.match(fx, /const STAGE_FRAC = 0\.42;/);
    assert.match(fx, /const EQ_TONE_HZ = 1000;/);
    assert.match(fx, /const EQ_STRIP_H = 92;\s*const EQ_STRIP_GAP = 3;/);
    assert.match(fx, /const EQ_GUT = 58;\s*const EQ_PT = 17;\s*const EQ_PB = 60;/);
    assert.match(fx, /const x0 = EQ_GUT;\s*const x1 = w - 12;/);
  });
});

describe('3. H7 and rule 16: one card per control, in dock order, never the same action twice in a row', () => {
  /** The on-screen word a card must name for an anchor. */
  const word = (a: string) => {
    if (a === 'display') return /display/i;
    if (a === 'play') return /play button/;
    const name = a.slice(a.indexOf(':') + 1);
    const label = ({ freq: 'FREQ', type: 'TYPE', gain: 'GAIN', q: 'Q', src: 'SOURCE' } as Record<string, string>)[name];
    return new RegExp(`\\b${label ?? name}\\b`);
  };
  const controlOf = (a: string) => (a === 'play' ? 'play' : a.replace(/^(key|lane|chip):/, ''));
  it('every dock key, every readout and the display is on the introduces list', () => {
    const need = ['display', 'play', 'lane:freq', ...BEZEL.map((b) => `bezel:${b}`), ...DOCK.map((k) => `key:${k}`)];
    for (const n of need) assert.ok(walk.introduces.includes(n as never), `${n} is not introduced`);
  });
  it('each introduced item gets its own callout: a Tour card that NAMES it', () => {
    for (const a of walk.introduces) assert.ok(walk.tour.some((c) => (c.introduces ?? []).includes(a) && word(a).test(c.line)), `${a}: no card names it`);
  });
  it('the Tour: the display, the EQ CURVE, the readouts, then one card per control in dock order, then ▶ — never one card for the whole dock', () => {
    assert.deepEqual(walk.tour.map((c) => c.id), ['display', 'curve', 'readouts', 'freq', 'type', 'gain', 'q', 'src', 'play']);
    const cards = walk.tour.filter((c) => (c.introduces ?? []).some((a) => /^(key:|lane:|play$)/.test(a)));
    assert.deepEqual(cards.map((c) => controlOf((c.introduces ?? [])[0])), [...DOCK, 'play']);
    for (const c of walk.tour) {
      assert.ok(!asList(c.anchor).includes('dock'), `${c.id}: one card for the whole dock`);
      const controls = [...new Set((c.introduces ?? []).filter((a) => /^(key:|lane:|chip:|play$)/.test(a)).map(controlOf))];
      assert.ok(controls.length <= 1, `${c.id} introduces ${controls.length} controls`);
    }
  });
  it('RATCHET: the FREQ key and its slider are ONE card that pulses the slider; no two cards in a row ask for the same action', () => {
    const fq = walk.tour.filter((c) => (c.introduces ?? []).some((a) => controlOf(a) === 'freq'));
    assert.equal(fq.length, 1, 'one FREQ card');
    assert.deepEqual([...(fq[0].introduces ?? [])].sort(), ['key:freq', 'lane:freq']);
    assert.deepEqual(fq[0].tapTargets, ['lane:freq']);
    assert.doesNotMatch(fq[0].line, /Tap FREQ/, 'FREQ is the only fader: on the slider from the start');
    const action = (taps: string[] | undefined) => [...new Set((taps ?? []).map(controlOf))].sort().join('|');
    for (let i = 1; i < walk.tour.length; i++) {
      const a = action(walk.tour[i - 1].tapTargets);
      if (a) assert.notEqual(action(walk.tour[i].tapTargets), a, `${walk.tour[i - 1].id} → ${walk.tour[i].id}`);
    }
    for (let i = 1; i < walk.steps.length; i++) assert.notDeepEqual(walk.steps[i].done, walk.steps[i - 1].done, walk.steps[i].id);
  });
});

describe('4. rule 6: the control, its readout and the part of the display it changes', () => {
  const isControl = (a: string) => /^(key:|lane:|chip:)/.test(a) || a === 'play';
  const isWatch = (a: string) => /^(glass:|bezel:)/.test(a) || a === 'display' || a === 'readouts';
  it('every Tour card on a control lights a watch spot; every step on a control lights a part of the display', () => {
    for (const c of walk.tour) if (asList(c.anchor).some(isControl)) assert.ok(asList(c.anchor).some(isWatch), `tour ${c.id}`);
    for (const s of walk.steps) if (asList(s.anchor).some(isControl)) assert.ok(asList(s.anchor).some((x) => /^glass:/.test(x) || x === 'display'), s.id);
  });
  it('each control card lights its readout and the EQ CURVE: FREQ, TYPE, GAIN, Q → their readouts + the curve; SOURCE → IN', () => {
    const anchorsOf = (id: string) => asList(walk.tour.find((c) => c.id === id)!.anchor);
    assert.deepEqual(anchorsOf('freq'), ['lane:freq', 'key:freq', 'bezel:freq', 'glass:curve']);
    assert.deepEqual(anchorsOf('type'), ['key:type', 'bezel:type', 'glass:curve']);
    assert.deepEqual(anchorsOf('gain'), ['key:gain', 'bezel:gain', 'glass:curve']);
    assert.deepEqual(anchorsOf('q'), ['key:q', 'bezel:q', 'glass:curve']);
    assert.deepEqual(anchorsOf('src'), ['key:src', 'glass:in']);
    assert.deepEqual(anchorsOf('curve'), ['glass:curve']);
  });
  it('a touch on any control lights its watch spots (touch.ts)', () => {
    assert.deepEqual(TO.watchSpots(walk, 'freq'), ['bezel:freq', 'glass:curve']);
    assert.deepEqual(TO.watchSpots(walk, 'gain'), ['bezel:gain', 'glass:curve']);
    assert.deepEqual(TO.watchSpots(walk, TO.paramControl(walk, 'source')), ['glass:in']);
    for (const k of [...DOCK, 'play']) assert.ok(TO.watchSpots(walk, k).length > 0, k);
  });
  it('every NOTICE points at something on screen: the display, a readout or a key — never LAB NOTES (addendum)', () => {
    for (const s of walk.steps) {
      const n = asList(s.noticeAnchor ?? s.anchor);
      assert.ok(n.some((x) => isWatch(x) || /^key:/.test(x)), `${s.id}: ${n.join(', ')}`);
      assert.ok(!n.some((x) => x.startsWith('well:')) && !asList(s.anchor).some((x) => x.startsWith('well:')), `${s.id}: lights LAB NOTES, which sits under the card`);
    }
  });
  it('step 3 lights the three dots its NOTICE names', () => {
    assert.deepEqual(step('eq.sweep').noticeAnchor, ['glass:dot1k', 'glass:out']);
  });
});

describe('5. rule 27: every short form is written out the first time it appears', () => {
  const map = walk.abbreviations ?? {};
  const TOKEN: Record<string, RegExp> = {
    EQ: /\bEQ\b/,
    Hz: /\bHz\b/,
    // "1k", "1.0k" — and "20 kHz", where the walk first writes "(k = 1,000 hertz)".
    k: /\d(?:\.\d)?k\b|\d kHz\b/,
    kHz: /\bkHz\b/,
    FREQ: /\bFREQ\b/,
    Q: /\bQ\b/,
    dB: /\bdB\b/,
  };
  /** "Q (quality factor, …)", "FREQUENCY (FREQ)", "(k = 1,000 hertz)" for k and kHz. */
  const explained = (t: string, abbr: string) => t.includes(`(${map[abbr]})`) || t.includes(`${map[abbr]} (${abbr})`) || t.includes(`${abbr} = ${map[abbr]}`) || ((abbr === 'k' || abbr === 'kHz') && t.includes('(k = 1,000 hertz)'));
  const inOrder = (): { id: string; text: string }[] => [
    { id: 'opening', text: `${walk.walkIntro!.learn} ${walk.walkIntro!.next}` },
    ...walk.tour.map((c) => ({ id: `tour.${c.id}`, text: c.line })),
    ...walk.steps.flatMap((s) => [
      { id: `${s.id}.do`, text: s.do },
      ...(s.keep ?? []).map((k, i) => ({ id: `${s.id}.keep${i + 1}`, text: k.hint })),
      { id: `${s.id}.done`, text: s.doneLine ?? '' },
      { id: `${s.id}.notice`, text: s.notice },
      { id: `${s.id}.why`, text: s.why },
    ]),
    { id: 'free', text: `${walk.freePlay} ${ST.SCREEN_INTRO_WALK_NOTE}` },
  ];
  const anyTime = (): { id: string; text: string }[] => [
    ...walk.tour.flatMap((c) => (c.requires ?? []).map((r) => ({ id: `tour.${c.id}.restore`, text: r.restore }))),
    ...walk.steps.flatMap((s) => (s.requires ?? []).map((r) => ({ id: `${s.id}.restore`, text: r.restore }))),
  ];
  it('the map (Q and dB as the owner asked: "Q (quality factor, the band’s width)", "dB (decibels)")', () => {
    assert.deepEqual(map, { EQ: 'EQUALIZER', Hz: 'hertz', k: '1,000 hertz', kHz: '1,000 hertz', FREQ: 'FREQUENCY', Q: 'quality factor, the band’s width', dB: 'decibels' });
    for (const a of Object.keys(map)) assert.ok(TOKEN[a], a);
  });
  it('RATCHET: in the order a student meets them, the first card using each short form writes it out; a line that can show any time always does', () => {
    for (const abbr of Object.keys(map)) {
      const first = inOrder().find((t) => TOKEN[abbr].test(t.text));
      if (first) assert.ok(explained(first.text, abbr), `${abbr} first appears on ${first.id} without (${map[abbr]})`);
    }
    for (const t of anyTime()) for (const abbr of Object.keys(map)) if (TOKEN[abbr].test(t.text)) assert.ok(explained(t.text, abbr), `${t.id}: ${abbr} not written out`);
  });
  it('Q and dB are written out on their first card: the readouts card and the GAIN card', () => {
    assert.match(walk.tour.find((c) => c.id === 'readouts')!.line, /Q \(quality factor, the band’s width\)/);
    assert.equal(inOrder().find((t) => TOKEN.Q.test(t.text))!.id, 'tour.readouts');
    assert.equal(inOrder().find((t) => TOKEN.dB.test(t.text))!.id, 'tour.gain');
    assert.match(walk.tour.find((c) => c.id === 'gain')!.line, /\+12 dB \(decibels\)/);
  });
  it('RATCHET (rule 34, owner 2026-11-30): age-13 words, no figurative verbs, no colon or semicolon chains in the walk’s own lines', () => {
    const FIGURATIVE = /\b(lifts?|packs?|tames?|colou?rs?|smears?|swallows?|carves?|rides?|crowds?)\b/i;
    for (const t of [...inOrder(), ...anyTime()]) assert.doesNotMatch(t.text, FIGURATIVE, `${t.id}: ${t.text}`);
    // "The display:" is a label; any other colon or semicolon joins two clauses.
    const own = [walk.walkIntro!.learn, walk.walkIntro!.next, ...walk.tour.map((c) => c.line.replace(/^The display: /, '')), walk.freePlay, ...walk.steps.flatMap((s) => [s.doneLine ?? '', ...(s.keep ?? []).map((k) => k.hint), ...(s.requires ?? []).map((r) => r.restore)])];
    for (const t of own) assert.doesNotMatch(t, /[:;]/, t);
    // Boost and cut are said in everyday words first, the term in brackets after (owner's EQ finding).
    const first = (re: RegExp) => inOrder().find((t) => re.test(t.text));
    assert.match(first(/\bboost/)!.text, /[Tt]urned up \(a boost\)/);
    assert.match(first(/\bcut\b/)!.text, /[Tt]urned down \(a cut\)/);
  });
  it('RATCHET: every ALL-CAPS short word in the words is a plain word, an on-screen label, or in the map', () => {
    const KNOWN = new Set(['TYPE', 'GAIN', 'SOURCE', 'PEAK', 'BELL', 'LOW', 'HIGH', 'SHELF', 'PASS', 'WIDE', 'NARROW', 'PINK', 'NOISE', 'WHITE', 'SINE', 'IN', 'OUT', 'CURVE', 'EQUALIZER', 'FREQUENCY', 'LAB', 'NOTES', 'DESIGNED', 'RESPONSE', 'GUIDE', 'ME', 'STEP', 'BY', 'EXPLORE', 'LOCKED']);
    const unknown = new Set<string>();
    for (const t of [...inOrder(), ...anyTime()]) for (const m of t.text.matchAll(/\b[A-Z][A-Z0-9]{1,7}\b/g)) if (!KNOWN.has(m[0]) && !(m[0] in map)) unknown.add(m[0]);
    assert.deepEqual([...unknown], []);
  });
});

describe('6. rule 20: tap targets', () => {
  const texts = (): { id: string; text: string; taps: string[] }[] => [
    { id: 'intro', text: `${walk.walkIntro!.learn} ${walk.walkIntro!.next}`, taps: walk.introTapTargets ?? [] },
    ...walk.tour.map((c) => ({ id: `tour.${c.id}`, text: c.line, taps: c.tapTargets ?? [] })),
    ...walk.steps.map((s) => ({ id: s.id, text: s.do, taps: s.tapTargets ?? [] })),
    { id: 'free', text: `${walk.freePlay} ${ST.SCREEN_INTRO_WALK_NOTE}`, taps: walk.freeTapTargets ?? [] },
  ];
  it('RATCHET: every card or step whose words say tap / press / open / pick / slide / drag declares a tap target, and each is a registered anchor', () => {
    const ok = tapAnchors();
    for (const t of texts()) {
      if (TT.TAP_WORDS.test(t.text)) assert.ok(t.taps.length > 0, `${t.id}: "${t.text}" has no tapTargets`);
      for (const a of t.taps) assert.ok(ok.has(a), `${t.id}: ${a}`);
    }
    for (const r of [...walk.steps.flatMap((s) => s.requires ?? []), ...walk.tour.flatMap((c) => c.requires ?? [])]) for (const a of r.tap ?? []) assert.ok(ok.has(a), a);
  });
  it('filled in the order the words name them', () => {
    assert.equal(walk.introTapTargets, undefined, 'the calm opening card names no control');
    assert.deepEqual(walk.freeTapTargets, ['guideMe', 'info']);
    for (const c of walk.tour.filter((x) => !['display', 'curve', 'readouts'].includes(x.id))) assert.deepEqual(c.tapTargets, (c.introduces ?? []).slice(0, 1), c.id);
    assert.deepEqual(step('eq.narrow').tapTargets, ['key:type', 'chip:type', 'key:q', 'chip:q']);
    // Steps 2 and 3: TYPE and GAIN first, pulsing only while their keep hint shows (done otherwise).
    assert.deepEqual(step('eq.listen').tapTargets, ['key:type', 'chip:type', 'key:gain', 'chip:gain', 'key:src', 'chip:src', 'play', 'key:q', 'chip:q']);
    assert.deepEqual(step('eq.sweep').tapTargets, ['key:type', 'chip:type', 'key:gain', 'chip:gain', 'play', 'lane:freq']);
    assert.deepEqual(step('eq.boostcut').tapTargets, ['key:gain', 'chip:gain']);
    assert.deepEqual(step('eq.highpass').tapTargets, ['key:type', 'chip:type']);
    // Word order: each target's label appears in the DO in the same order.
    const LABEL: Record<string, RegExp> = { freq: /\bFREQ\b/, type: /\bTYPE\b/, gain: /\bGAIN\b/, q: /\bQ\b/, src: /\bSOURCE\b/, play: /play button|playing/ };
    for (const s of walk.steps) {
      // A kept value's control (TYPE, GAIN on steps 2–3) is named by its keep hint, not the DO.
      const kept = new Set((s.keep ?? []).flatMap((k) => E.ruleParams(k.rule)));
      const pos = (s.tapTargets ?? []).filter((a) => !a.startsWith('chip:') && !kept.has(TT.tapName(a))).map((a) => s.do.search(LABEL[TT.tapName(a)]));
      assert.ok(pos.every((p) => p >= 0), `${s.id}: a target its words do not name`);
      assert.deepEqual(pos, [...pos].sort((a, b) => a - b), `${s.id}: targets out of word order`);
    }
  });
  const ctxFor = (id: string, st: Record<string, unknown>, tray: string | null = null, blocked?: Record<string, string>) => {
    const s = step(id);
    return { walk, rule: s.done, keep: (s.keep ?? []).map((k) => k.rule), state: { ...START, ...st }, used: new Set<string>(), tray, blocked };
  };
  const now = (id: string, st: Record<string, unknown>, tray: string | null = null, blocked?: Record<string, string>) => TT.pulseTargets(step(id).tapTargets!, ctxFor(id, st, tray, blocked), () => true);
  it('a DO step pulses one target at a time, in order; one already set is skipped', () => {
    // Step 1 opens on PEAK (BELL): straight to Q, then 8 NARROW in its tray.
    assert.deepEqual(now('eq.narrow', {}), ['key:q']);
    assert.deepEqual(now('eq.narrow', {}, 'q'), ['chip:q']);
    assert.deepEqual(now('eq.narrow', { type: TYPE.lowShelf }), ['key:type'], 'TYPE off PEAK (BELL): TYPE first');
    // Step 2 opens on PINK NOISE: straight to ▶ (grayed on the web: Q next), then Q.
    assert.deepEqual(now('eq.listen', { q: 8 }), ['play']);
    assert.deepEqual(now('eq.listen', { q: 8 }, null, { playing: 'grayed' }), ['key:q']);
    assert.deepEqual(now('eq.listen', { q: 8, source: 'white' }), ['key:src']);
    assert.deepEqual(now('eq.listen', { q: 8, source: 'white' }, 'src'), ['chip:src']);
    // Step 3: playing, then the slider.
    assert.deepEqual(now('eq.sweep', { playing: true, q: 0.7 }), ['lane:freq']);
    assert.deepEqual(now('eq.sweep', { playing: true, q: 0.7, gain: -6 }), ['key:gain'], 'a cut: GAIN first (its keep hint leads)');
    assert.deepEqual(now('eq.listen', { q: 8, type: TYPE.highPass }), ['key:type'], 'off the bell: TYPE first');
    // Step 4: GAIN, then -6 dB in its tray.
    assert.deepEqual(now('eq.boostcut', {}), ['key:gain']);
    assert.deepEqual(now('eq.boostcut', {}, 'gain'), ['chip:gain']);
    // Step 5: TYPE, then HIGH-PASS.
    assert.deepEqual(now('eq.highpass', {}), ['key:type']);
    assert.deepEqual(now('eq.highpass', {}, 'type'), ['chip:type']);
  });
});

describe('7. rule 13: every setting an instruction quotes is drawn on the page, exactly', () => {
  /** Every label the EQ page draws on its trays (FREQ is a slider: its choices are not drawn). */
  const labels = (): Set<string> => {
    const out = new Set<string>(['-12 dB', '-6 dB', '0 dB', '+6 dB', '+12 dB', 'PINK NOISE', 'SINE 440 Hz', 'WHITE NOISE']);
    for (const m of EQ.slice(EQ.indexOf("label: 'FILTER TYPE'")).matchAll(/\{ label: '([^']+)', value:/g)) out.add(m[1]);
    assert.match(CONFIGS, /const srcSine = \(hz: number\) => \(\{ label: `SINE \$\{hz\} Hz`/);
    assert.match(CONFIGS, /const SRC_PINK = \{ label: 'PINK NOISE'/);
    assert.match(CONFIGS, /const SRC_WHITE = \{ label: 'WHITE NOISE'/);
    return out;
  };
  const quoted = (t: string): string[] => [...t.matchAll(/[-+−]?\d+ dB\b|PEAK \(BELL\)|LOW SHELF|HIGH SHELF|HIGH-PASS|LOW-PASS|\d(?:\.\d)? WIDE|\d NARROW|PINK NOISE|WHITE NOISE|SINE \d+ Hz/g)].map((m) => m[0]);
  const texts = () => [
    ...walk.tour.map((c) => ({ id: `tour.${c.id}`, text: c.line, tray: ['type', 'gain', 'q', 'src'].includes(c.id) })),
    // The DOs (content.ts, owner-approved 2026-11-30): their quoted settings too, character for character.
    ...walk.steps.map((s) => ({ id: s.id, text: s.do, tray: false })),
    ...walk.steps.flatMap((s) => (s.requires ?? []).map((r) => ({ id: `${s.id}.restore`, text: r.restore, tray: (r.tap ?? []).some((a) => a.startsWith('chip:')) }))),
    ...walk.steps.flatMap((s) => (s.keep ?? []).map((k, i) => ({ id: `${s.id}.keep${i + 1}`, text: k.hint, tray: true }))),
    ...walk.tour.flatMap((c) => (c.requires ?? []).map((r) => ({ id: `tour.${c.id}.restore`, text: r.restore, tray: (r.tap ?? []).some((a) => a.startsWith('chip:')) }))),
  ];
  it('RATCHET: a card that opens a row of settings says so and what to pick; a restore line on a tray says "tap … and pick"', () => {
    for (const t of texts()) {
      if (!t.tray) continue;
      if (t.id.startsWith('tour.') && !t.id.endsWith('.restore')) assert.match(t.text, /\brow of settings opens\b/, `${t.id}: does not say what opens`);
      if (t.id.endsWith('.restore')) assert.match(t.text, /\b[Tt]ap [A-Z-]+(?: \([A-Z ]+\))? and pick\b/, `${t.id}: does not say what to tap and pick`);
      // Age-13 pass (rule 34, 2026-11-30): "A row of settings opens. Pick …" is its own sentence.
      assert.match(t.text, /\b[Pp]ick\b/, `${t.id}: does not say what to pick`);
      assert.ok(quoted(t.text).length > 0, `${t.id}: names no setting`);
    }
  });
  it('RATCHET: every quoted label is drawn on the page, exactly (the GAIN chips print "-6 dB" with a plain hyphen)', () => {
    const ok = labels();
    assert.ok(ok.has('PEAK (BELL)') && ok.has('8 NARROW') && ok.has('0.7 WIDE') && ok.has('HIGH-PASS'));
    for (const t of texts()) for (const q of quoted(t.text)) assert.ok(ok.has(q), `${t.id}: "${q}" is not a label on the page`);
    const gain = walk.tour.find((c) => c.id === 'gain')!.line;
    assert.match(gain, /Pick -12 dB, -6 dB, 0 dB, \+6 dB or \+12 dB/);
  });
  it('action → result: the tap first, then (its own sentence) what changes and where to look', () => {
    for (const c of walk.tour.filter((x) => DOCK.includes(x.id))) {
      assert.match(c.line, c.id === 'freq' ? /Drag the slider/ : /^Tap [A-Z]+\b/, `${c.id}: says the action`);
      assert.ok(c.line.split(/(?<=\.)\s+/).length >= 2, `${c.id}: the result is its own sentence`);
      assert.match(c.line, c.id === 'src' ? /display/ : /EQ CURVE/, `${c.id}: says where to look`);
    }
  });
  it('the SOURCE card says what is true here: the display is a model, the same test wave whatever plays (fxAnim EqFlow ignores the source)', () => {
    assert.match(walk.tour.find((c) => c.id === 'src')!.line, /The display keeps drawing its own 1 kHz test tone/);
    assert.match(EQ, /anim: \(v\) => \(\{ kind: 'eq', bands: \[eqBandOf\(v\)\] \}\),/);
  });
});

describe('8. rules 15, 29, 31: the words are always true for what is on screen', () => {
  const J = (r: unknown) => JSON.stringify(r);
  const need = (id: string) => (step(id).requires ?? []).map((r) => J(r.rule)).sort();
  const BELL = J({ param: 'type', eq: TYPE.peak });
  const BOOST = J({ param: 'gain', min: 6 });
  it('what each NOTICE needs, checked on the display (2026-11-30)', () => {
    assert.deepEqual(need('eq.narrow'), [BOOST, J({ param: 'freq', near: 1000 })].sort(), '"the bell around the 1k dot": a boost, FREQ near 1k');
    assert.deepEqual(need('eq.listen'), [BELL, BOOST].sort(), '"a thin ring … a broad change in tone": a boosted bell');
    assert.deepEqual(need('eq.sweep'), [BELL, BOOST].sort(), '"the boost travel", the dots rise as "the bell" passes');
    assert.deepEqual(need('eq.boostcut'), [BELL], '"the bell flips from a rise to a dip"');
    assert.deepEqual(need('eq.highpass'), [], 'its own task is all the NOTICE needs');
  });
  it('the FREQ requirement is the readout’s 1.0k, a drag can reach it (− / + jump about 25 % a tap)', () => {
    const r = step('eq.narrow').requires!.find((x) => 'param' in x.rule && x.rule.param === 'freq')!;
    assert.deepEqual(E.nearBand(r.rule as { near: number }).map((x: number) => Math.round(x)), [960, 1040]);
    assert.match(r.restore, /^Drag the slider until the FREQ \(FREQUENCY\) readout says 1\.0k/);
    // The readout rounds to one decimal of kHz (formatShort): 960–1040 Hz all read 1.0k.
    assert.match(EQ, /formatShort: \(v\) => \(v >= 1000 \? `\$\{\(v \/ 1000\)\.toFixed\(1\)\}k` : `\$\{Math\.round\(v\)\}`\),/);
  });
  it('Tour cards: GAIN asks for a bell or a shelf (a pass filter locks it), Q for the bell; the others assume nothing', () => {
    const reqs = (id: string) => (walk.tour.find((c) => c.id === id)!.requires ?? []).map((r) => J(r.rule));
    assert.deepEqual(reqs('gain'), [J({ param: 'type', min: TYPE.peak, max: TYPE.highShelf })]);
    assert.deepEqual(reqs('q'), [BELL]);
    for (const id of ['display', 'curve', 'readouts', 'freq', 'type', 'src', 'play']) assert.deepEqual(reqs(id), [], id);
    const gain = walk.tour.find((c) => c.id === 'gain')!;
    for (const type of [TYPE.highPass, TYPE.lowPass]) {
      const r = RQ.viewRestore({ kind: 'tour', at: 6, card: gain, first: false }, { ...START, type });
      assert.ok(r, String(type));
      assert.deepEqual(r.lines, ['HIGH-PASS and LOW-PASS have no gain, so GAIN reads LOCKED. Tap TYPE and pick PEAK (BELL), LOW SHELF or HIGH SHELF to use it.']);
      assert.deepEqual(r.tap, ['key:type', 'chip:type']);
    }
    for (const type of [TYPE.peak, TYPE.lowShelf, TYPE.highShelf]) assert.equal(RQ.viewRestore({ kind: 'tour', at: 6, card: gain, first: false }, { ...START, type }), null);
  });
  it('RATCHET: an unmet precondition leads the DO as "First, …" (then "Then, …"), with its control pulsing; a value the DO sets is the task, never a precondition', () => {
    const s1 = RQ.stepDoNow(step('eq.narrow'), { ...START, gain: 0, freq: 1250 });
    assert.deepEqual(s1.lead, [
      'First, tap GAIN and pick +6 dB or +12 dB (decibels).',
      // Engine L4 (2026-11-30, coordinator's go): no comma between "Then" and an instruction verb.
      'Then drag the slider until the FREQ (FREQUENCY) readout says 1.0k (k = 1,000 hertz).',
    ]);
    assert.equal(s1.text, step('eq.narrow').do);
    assert.deepEqual(s1.tap, ['key:gain', 'chip:gain', 'lane:freq']);
    // Steps 2 and 3 ask for the boosted bell through `keep` (it is in their done rule, so it gates their sequence).
    assert.deepEqual(RQ.stepDoNow(step('eq.listen'), { ...START, q: 8, type: TYPE.highShelf }).lead, ['First, tap TYPE and pick PEAK (BELL).']);
    assert.deepEqual(RQ.stepDoNow(step('eq.sweep'), { ...START, q: 0.7, gain: -6 }).lead, ['First, tap GAIN and pick +6 dB or +12 dB (decibels).']);
    assert.deepEqual(RQ.stepDoNow(step('eq.sweep'), { ...START, q: 0.7, gain: 0, type: TYPE.lowPass }).lead, [
      'First, tap TYPE and pick PEAK (BELL).',
      'Then tap GAIN and pick +6 dB or +12 dB (decibels).',
    ]);
    assert.deepEqual(RQ.stepDoNow(step('eq.boostcut'), { ...START, type: TYPE.lowPass }).lead, ['First, tap TYPE and pick PEAK (BELL).']);
    assert.deepEqual(RQ.stepDoNow(step('eq.boostcut'), { ...START, gain: 12 }).lead, [], 'GAIN is the task of step 4');
    for (const s of walk.steps) assert.deepEqual(RQ.stepDoNow(s, START).lead, [], `${s.id}: nothing to ask on the page as it opens`);
  });
  it('RATCHET: no fix-it line that may already be met: no "if it does not", no given / walkDo; keep only where the done rule holds it', () => {
    for (const s of walk.steps) {
      assert.doesNotMatch(s.do, /\bif it (does|is) not\b|\balready\b/i, s.id);
      assert.equal(s.given, undefined, s.id);
      assert.equal(s.walkDo, undefined, `${s.id}: no conditional clause to drop (rule 31)`);
      for (const k of s.keep ?? []) {
        assert.ok(JSON.stringify(s.done).includes(JSON.stringify(k.rule)), `${s.id}: a keep the done rule does not hold`);
        assert.match(k.hint, /^First, /, s.id);
      }
    }
    assert.deepEqual(walk.steps.filter((s) => s.keep).map((s) => s.id), ['eq.narrow', 'eq.listen', 'eq.sweep']);
    assert.deepEqual(RQ.stepDoNow(step('eq.narrow'), { ...START, type: TYPE.lowShelf }).lead, ['First, tap TYPE and pick PEAK (BELL).']);
  });
  it('RATCHET: a listening step’s sequence moves only while the boosted bell holds (the rules sit inside the done rule’s own `all`)', () => {
    for (const id of ['eq.listen', 'eq.sweep']) {
      const d = step(id).done as { all: Rule[] };
      assert.ok('all' in d, id);
      const plain = d.all.filter((r) => !('seq' in r)).map((r) => JSON.stringify(r));
      for (const r of [BELL, BOOST]) assert.ok(plain.includes(r), `${id}: ${r}`);
    }
  });
  it('RATCHET: every step counts only with what its NOTICE needs (flow.ts stepRule)', () => {
    for (const s of walk.steps) {
      const rule = JSON.stringify(F.stepRule(s));
      for (const r of s.requires ?? []) assert.ok(rule.includes(JSON.stringify(r.rule)), `${s.id}: ${JSON.stringify(r.rule)}`);
    }
  });
  it('the hand-off: no rolled-in NOTICE flips to "set it back" while the next task is done (engine gap B)', () => {
    // Step 1 (needs GAIN +6 dB) → step 2 changes Q only; step 5 is last.
    const v = { kind: 'do', at: 0, step: step('eq.listen'), n: 2, notice: { step: step('eq.narrow'), n: 1, done: true } } as Parameters<typeof RQ.viewRestore>[0];
    assert.equal(RQ.viewRestore(v, { ...START, q: 0.7, playing: true }), null);
  });
});

describe('9. rule 19: done lines', () => {
  it('RATCHET: every step says what the student did: ≤ 60 characters, "You …", no "N of total"', () => {
    for (const s of walk.steps) {
      assert.ok(s.doneLine, `${s.id}: no doneLine`);
      assert.ok(s.doneLine.length <= SG.DONE_LINE_MAX, `${s.id}: ${s.doneLine.length}`);
      assert.match(s.doneLine, /^You /, s.id);
      assert.doesNotMatch(s.doneLine, /\b\d+ of \d+\b/, s.id);
    }
  });
});

describe('10. the whole walk, start to end, as a newcomer meets it', () => {
  type V = { kind: string; n?: number; card?: { id: string }; notice?: { n: number; done: boolean } };
  it('opening → nine Tour cards → five steps (each counted on release, in order; 2–4 wait on NEXT) → free play', () => {
    let s: Record<string, unknown> = { ...START };
    const r = F.createWalkRunner(walk, s, 0, { deferDone: true });
    const g = SG.createDoneGate(() => r);
    let t = 0;
    const view = () => r.view() as V;
    const feed = (o: Record<string, unknown>, dragging = false) => {
      s = { ...s, ...o };
      t += 10;
      return g.change(s, dragging, t);
    };
    const beat = () => {
      t += SG.DONE_BEAT_MS;
      return g.tick(t);
    };
    assert.equal(view().kind, 'intro');
    r.next();
    const tour: string[] = [];
    while (view().kind === 'tour') {
      tour.push(view().card!.id);
      r.next();
    }
    assert.deepEqual(tour, ['display', 'curve', 'readouts', 'freq', 'type', 'gain', 'q', 'src', 'play']);
    // 1. PEAK (BELL) is on; Q to 8 NARROW.
    assert.deepEqual([view().kind, view().n], ['do', 1]);
    assert.equal(feed({ q: 4 }), 'none');
    assert.equal(feed({ q: 8 }), 'done');
    assert.equal(beat(), true);
    // 2. ▶ on PINK NOISE, then Q from 8 NARROW to 0.7 WIDE; a listening step: NEXT.
    assert.deepEqual([view().kind, view().n, view().notice?.n], ['do', 2, 1]);
    assert.equal(feed({ q: 0.7 }), 'none', 'not before ▶');
    assert.equal(feed({ q: 8 }), 'none');
    assert.equal(feed({ playing: true }), 'none');
    assert.equal(feed({ q: 0.7 }), 'done');
    beat();
    assert.deepEqual([view().kind, view().n], ['listen', 2]);
    r.next();
    // 3. Still playing: FREQ to the bottom, release, then the top, release.
    assert.deepEqual([view().kind, view().n], ['do', 3]);
    assert.equal(feed({ freq: 8000 }), 'none', 'the top before the bottom does not count');
    assert.equal(feed({ freq: 100 }, true), 'held', 'mid-drag: never judged');
    assert.equal(feed({}), 'none', 'released at the bottom: half way');
    assert.equal(feed({ freq: 8000 }, true), 'held');
    assert.equal(feed({}), 'done', 'released at the top: done');
    assert.equal(view().n, 3, 'the beat: the change stays in view');
    beat();
    assert.equal(view().kind, 'listen');
    r.next();
    // 4. GAIN +6 dB (where it stands), then -6 dB.
    assert.deepEqual([view().kind, view().n], ['do', 4]);
    assert.equal(feed({ gain: -6 }), 'done');
    beat();
    assert.equal(view().kind, 'listen');
    r.next();
    // 5. TYPE to HIGH-PASS.
    assert.deepEqual([view().kind, view().n], ['do', 5]);
    assert.equal(feed({ type: TYPE.lowPass }), 'none');
    assert.equal(feed({ type: TYPE.highPass }), 'done');
    beat();
    assert.equal(view().kind, 'free');
    assert.equal(view().notice?.n, 5);
  });
  it('step 3 does not count on a cut, off the bell, or with the sound off; it counts once they are put back', () => {
    const at = 1 + walk.tour.length + 2;
    let s: Record<string, unknown> = { ...START, q: 0.7, playing: true, gain: -6 };
    const r = F.createWalkRunner(walk, s, at);
    assert.equal((r.view() as V).n, 3);
    const set = (o: Record<string, unknown>) => r.setState((s = { ...s, ...o }));
    assert.equal(set({ freq: 100 }), false);
    assert.equal(set({ freq: 8000 }), false, 'a cut: "the boost travel" would not be true');
    assert.equal(set({ gain: 6, type: TYPE.lowShelf }), false);
    assert.equal(set({ type: TYPE.peak }), false);
    assert.equal(set({ freq: 100 }), false);
    assert.equal(set({ playing: false, freq: 8000 }), false, 'the sound off');
    assert.equal(set({ playing: true, freq: 100 }), false);
    assert.equal(set({ freq: 8000 }), true);
  });
});

describe('11. rule 10: the card never covers what it points at (375x667 and 375x812, measured 2026-11-30)', () => {
  type R4 = [number, number, number, number];
  type Rect = { x: number; y: number; w: number; h: number };
  const R = ([x, y, w, h]: R4): Rect => ({ x, y, w, h });
  /**
   * The EQ EXPLORE page as measured in the preview (own tab, the DOM boxes of
   * each registered spot by its aria-label; FREQ on the slider). A one-line
   * subtitle: the tabs end at 100, the glass [10,110,355,160], the readouts
   * [10,270,355,44] (54 tall only while the first-visit captions show), the
   * display toggle 383–417, the well 417–542. At 812 the lane, dock and keys
   * sit 145 pt lower and the well is 145 pt taller (measured). Trays as
   * measured: TYPE [8,368,359,168] (two chip rows from 409), GAIN [8,440,359,96]
   * (one row at 481).
   */
  const at = (dy: number): Record<string, R4> => ({
    tabs: [0, 59, 375, 41],
    display: [10, 110, 355, 160],
    readouts: [10, 270, 355, 44],
    well: [0, 417, 375, 125 + dy],
    play: [323, 12, 38, 38],
    info: [274, 17, 31, 27],
    guideMe: [12, 499, 351, 59],
    lane: [8, 550 + dy, 359, 48],
    dock: [0, 542 + dy, 375, 125],
    'key:freq': [8, 605 + dy, 67, 53],
    'key:type': [81, 605 + dy, 67, 53],
    'key:gain': [154, 605 + dy, 67, 53],
    'key:q': [227, 605 + dy, 67, 53],
    'key:src': [300, 605 + dy, 67, 53],
    'bezel:type': [11, 270, 79, 44],
    'bezel:freq': [90, 270, 80, 44],
    'bezel:gain': [170, 270, 80, 44],
    'bezel:q': [250, 270, 80, 44],
  });
  const SIZES: { name: string; W: number; H: number; geo: Record<string, R4>; tray?: { key: string; tray: R4; chips: Record<string, R4> } }[] = [
    { name: '375x667', W: 375, H: 667, geo: at(0) },
    { name: '375x812', W: 375, H: 812, geo: at(145) },
    { name: '375x667, GAIN tray open', W: 375, H: 667, geo: at(0), tray: { key: 'gain', tray: [8, 440, 359, 96], chips: { 'chip:gain': [19, 481, 318, 44] } } },
  ];
  const steps = walk.steps;
  const LINE = LY.CHARS_PER_LINE;
  const ln = (t: string) => Math.max(1, Math.ceil(t.length / LINE));
  const fixedOf = (v: Parameters<typeof SP.viewAnchors>[0]): number => {
    let h = 16 + 30;
    if (v.kind === 'intro') return h + 6 + 36 + 60;
    if (v.kind === 'tour') return h + 6 + ln(v.card.line) * 19 + 6 + 36;
    if (v.kind === 'listen') return h + 6 + ln(v.step.doneLine ?? '') * 19 + 6 + 15 + ln(LY.firstSentence(v.step.notice)[0]) * 18 + 6 + 36;
    if (v.kind === 'do') {
      if (v.notice) h += 6 + ln(v.notice.step.doneLine ?? '') * 19 + 6 + 15 + ln(LY.firstSentence(v.notice.step.notice)[0]) * 18 + 6 + 25;
      h += 6 + ln(v.step.do) * 19;
    }
    return h;
  };
  const views: { id: string; view: Parameters<typeof SP.viewAnchors>[0]; cardH: number }[] = [
    { id: 'intro', view: { kind: 'intro', at: 0 }, cardH: 330 },
    ...walk.tour.map((card, i) => ({ id: `tour.${card.id}`, view: { kind: 'tour' as const, at: i + 1, card, first: i === 0 }, cardH: 150 })),
    ...steps.map((s, i) => ({ id: s.id, view: { kind: 'do' as const, at: 20 + i, step: s, n: i + 1 }, cardH: 130 })),
    // A NOTICE rolls in above the next DO only after a step that is not a listening one.
    ...steps.slice(1).flatMap((s, i) => (steps[i].needsSound ? [] : [{ id: `${s.id} (NOTICE of ${steps[i].id} rolled in)`, view: { kind: 'do' as const, at: 40 + i, step: s, n: i + 2, notice: { step: steps[i], n: i + 1, done: true } }, cardH: 260 }])),
    ...steps.filter((s) => s.needsSound).map((s) => ({ id: `${s.id} (listening)`, view: { kind: 'listen' as const, at: 60, step: s, n: steps.indexOf(s) + 1, done: true }, cardH: 200 })),
  ];
  function place(size: (typeof SIZES)[number], v: (typeof views)[number]) {
    const geo: Record<string, Rect | undefined> = Object.fromEntries(Object.entries(size.geo).map(([k, r]) => [k, R(r)]));
    if (size.tray) {
      geo.tray = R(size.tray.tray);
      for (const [k, r] of Object.entries(size.tray.chips)) geo[k] = R(r);
    }
    const trayOpen = size.tray?.key ?? null;
    const lane = 'freq';
    const rectOf = (r: { region: string; box?: Rect }): Rect | null => {
      const m = geo[r.region];
      if (!m) return null;
      const g = r.box ? LY.glassRect(m, r.box) : m;
      if (r.region.startsWith('well:') || r.region === 'guideMe') return LY.clipRect({ x: g.x, y: Math.max(g.y, geo.well!.y), w: g.w, h: Math.min(g.y + g.h, geo.well!.y + geo.well!.h) - Math.max(g.y, geo.well!.y) }, size.W, size.H);
      return g;
    };
    const resolved = SP.viewAnchors(v.view).map((a) => SP.resolveAnchor(a, lane, walk.glass)).filter((r): r is NonNullable<typeof r> => r != null);
    const tapList = TT.viewTapTargets(walk, v.view);
    if (trayOpen && (resolved.some((r) => r.keyName === trayOpen) || TT.trayNamed(walk, trayOpen, tapList))) resolved.push({ key: 'tray', region: 'tray', hard: true });
    const lit = resolved.flatMap((r) => {
      const m = rectOf(r);
      return m && m.h > 0 ? [{ rect: LY.padRect(m), hard: r.hard, key: r.key }] : [];
    });
    const taps = tapList.flatMap((a) => {
      const r = SP.resolveAnchor(a, lane, walk.glass);
      const m = r ? rectOf(r) : null;
      return m ? [{ key: a, rect: LY.padRect(m, LY.TAP_PAD) }] : [];
    });
    const names = new Set<string>([...resolved.filter((r) => r.keyName).map((r) => r.keyName!), ...tapList.map((a) => TO.controlName(a)).filter((n): n is string => n != null)]);
    const own = new Set(resolved.map((r) => r.key));
    const watch = [...new Set([...names].flatMap((n) => TO.watchSpots(walk, n)))]
      .filter((a) => !own.has(a))
      .flatMap((a) => {
        const r = SP.resolveAnchor(a, lane, walk.glass);
        const m = r ? rectOf(r) : null;
        return m ? [LY.padRect(m, LY.TAP_PAD)] : [];
      });
    const blocks = [geo.dock!, geo.lane!].map((r) => LY.padRect(r));
    const readOnly = v.view.kind === 'intro' || !lit.length;
    const rolling = v.view.kind === 'do' && v.view.notice != null;
    const noticeKeys = new Set<string>(rolling && v.view.kind === 'do' && v.view.notice ? asList(v.view.notice.step.noticeAnchor ?? v.view.notice.step.anchor) : []);
    const named = TT.trayNamed(walk, trayOpen, [...SP.viewAnchors(v.view), ...tapList]);
    const avoid = trayOpen && !lit.some((l) => l.key === 'tray') ? LY.padRect(geo.tray!) : null;
    const k = LY.cardKeepOut({ lit: readOnly ? [] : lit, taps: taps.map((t) => t.rect), blocks, watch: readOnly ? [] : watch, avoid, rolling, noticeKeys, trayNamed: named });
    const minH = fixedOf(v.view);
    const cardH = Math.max(v.cardH, minH);
    const base = { W: size.W, H: size.H, topLimit: geo.tabs!.y + geo.tabs!.h, bottomLimit: size.H, hard: k.hard, may: k.may, primary: readOnly ? null : (lit[0]?.rect ?? null), cardH, minH };
    const slot = LY.placeCard({ ...base, soft: k.soft, readouts: k.readouts });
    const roomClear = LY.placeCard({ ...base, hard: [...k.hard, ...k.soft, ...k.readouts], soft: [], readouts: [], may: [] }).maxHeight;
    const roomOverReadouts = LY.placeCard({ ...base, hard: [...k.hard, ...k.soft], soft: [], readouts: [], may: [] }).maxHeight;
    const h = Math.min(cardH, slot.maxHeight);
    const card: Rect = { x: 0, y: slot.top != null ? slot.top : size.H - (slot.bottom ?? 0) - h, w: size.W, h };
    return { card, slot, lit, taps, blocks, minH, readoutsNeeded: roomClear < Math.max(LY.CARD_SHRINK_H, minH), displayNeeded: roomOverReadouts < minH };
  }
  for (const size of SIZES) {
    it(`RATCHET ${size.name}: every card and step clears the lane + dock, every tap target and every focus spot`, () => {
      const bad: string[] = [];
      for (const v of views) {
        const { card, slot, lit, taps, blocks, minH, readoutsNeeded, displayNeeded } = place(size, v);
        // At least the card's fixed part. With a tray left open (GAIN, from step 4, or from
        // restoring +6 dB on step 1) at least the shrink height: the band between the readouts
        // and the tray is 99 pt (step 5's card is 90) or, over the readouts, 164 pt for the
        // rolled-in step 1 → 2 card (221), whose words then scroll above its foot (engine R4).
        const floor = size.tray ? LY.CARD_SHRINK_H : Math.max(LY.CARD_SHRINK_H, minH);
        if (slot.maxHeight < floor) bad.push(`${v.id}: only ${slot.maxHeight} pt of room for ${minH}`);
        for (const b of blocks) if (LY.overlaps(card, b)) bad.push(`${v.id}: over the lane / dock`);
        for (const t of taps) if (LY.overlaps(card, t.rect)) bad.push(`${v.id}: over tap target ${t.key}`);
        for (const l of lit) {
          if (l.key.startsWith('well:') || !LY.overlaps(card, l.rect)) continue;
          if ((l.key === 'readouts' || l.key.startsWith('bezel:')) && readoutsNeeded) continue;
          if (size.tray && displayNeeded && !l.hard) continue;
          bad.push(`${v.id}: over focus spot ${l.key}`);
        }
      }
      assert.deepEqual(bad, []);
    });
  }
  it('RATCHET (nothing truncated): at 375x667 every card and step gets room for its whole instruction and its NOTICE’s first sentence', () => {
    const bad: string[] = [];
    for (const v of views) {
      const { slot, minH } = place(SIZES[0], v);
      if (slot.maxHeight < minH) bad.push(`${v.id}: ${slot.maxHeight} pt for ${minH} pt of words`);
    }
    assert.deepEqual(bad, []);
  });
  it('RATCHET (ready): no dim over anything a card lights or names; no walkDim on its keys', () => {
    const shrink = (r: Rect): Rect => ({ x: r.x + 1, y: r.y + 1, w: r.w - 2, h: r.h - 2 });
    for (const size of SIZES) {
      const bad: string[] = [];
      for (const v of views) {
        const { lit, taps } = place(size, v);
        const panes = LY.dimPanes([...lit.map((l) => l.rect), ...taps.map((t) => t.rect)], size.W, size.H);
        for (const spot of [...lit, ...taps]) if (panes.some((p) => LY.overlaps(p, shrink(spot.rect)))) bad.push(`${size.name} ${v.id}: a dim pane over ${spot.key}`);
        const resolved = SP.viewAnchors(v.view).map((a) => SP.resolveAnchor(a, 'freq', walk.glass)).filter((r): r is NonNullable<typeof r> => r != null);
        const named = [...SP.viewAnchors(v.view), ...TT.viewTapTargets(walk, v.view)];
        const keys = SP.focusKeys(resolved, named);
        for (const a of named) {
          const m = /^(key|lane):(.+)$/.exec(a);
          if (m && !keys.includes(m[2])) bad.push(`${size.name} ${v.id}: ${m[2]} would be walkDim`);
        }
      }
      assert.deepEqual(bad, []);
    }
  });
});

describe('12. the owner-approved rewrites (2026-11-30, report section 2 A–E): words and wiring agree', () => {
  it('step 1: the tap and the pick spelled out; the NOTICE on the EQ CURVE and the Q key, never LAB NOTES', () => {
    const s1 = step('eq.narrow');
    assert.equal(s1.do, 'Tap Q and pick 8 NARROW from its row of settings.');
    assert.equal(s1.notice, 'On the EQ CURVE the bell around the 1k dot gets thin. The Q key reads 8 NARROW.');
    // The Q KEY: the rolled-in card covers the readout strip at 375x667 (checked on screen).
    assert.deepEqual(s1.noticeAnchor, ['glass:curve', 'key:q']);
    for (const s of walk.steps) assert.doesNotMatch(`${s.do} ${s.notice} ${s.doneLine}`, /LAB NOTES|DESIGNED RESPONSE|caption/, `${s.id}: names LAB NOTES, which sits under the card`);
  });
  it('step 2: the Delay step-1 pattern (SOURCE, its pick, ▶ at the top, then Q)', () => {
    assert.equal(step('eq.listen').do, 'Tap SOURCE and pick PINK NOISE from its row of settings. Then tap the play button at the top, and tap Q to switch between 8 NARROW and 0.7 WIDE.');
  });
  it('step 3: the bell slides, and the wave on OUT is biggest at the 1 kHz dot (owner pick A, 2026-12-01)', () => {
    assert.equal(step('eq.sweep').notice, 'You hear the boost move from low to high. On the EQ CURVE the bell slides along. The wave on OUT is biggest when the bell passes the 1 kHz dot.');
    assert.match(read('src/screens/lab/fxAnim.tsx'), /const dotY = eqCurveY\(toneDb, mid, halfH, EQ_STRIP_RANGE_DB\);/);
  });
  it('step 4: the chip labels exactly as printed ("-6 dB", a plain hyphen)', () => {
    assert.equal(step('eq.boostcut').do, 'Tap GAIN and pick +6 dB, then -6 dB. Leave FREQ where it is.');
    assert.doesNotMatch(step('eq.boostcut').do, /−/);
  });
  it('step 5 (C1): pick HIGH-PASS; the NOTICE shows GAIN and Q reading LOCKED and lights both keys (no "tap through GAIN": a locked key opens nothing)', () => {
    const s5 = step('eq.highpass');
    assert.equal(s5.do, 'Tap TYPE and pick HIGH-PASS from its row of settings.');
    assert.equal(s5.notice, 'GAIN and Q now read LOCKED. This HIGH-PASS has no gain, and Q does nothing on it. On the EQ CURVE, everything below FREQ drops away. It gets 12 dB quieter each time the frequency halves (an octave).');
    assert.deepEqual(s5.done, { param: 'type', eq: TYPE.highPass });
    assert.deepEqual(s5.noticeAnchor, ['glass:curve', 'key:gain', 'key:q']);
    // HIGH-PASS locks both (ignoredBy): the NOTICE is the task's own result.
    assert.match(EQ, /if \(id === EQ_GAIN && pass\) return/);
    assert.match(EQ, /if \(id === EQ_Q && v\[EQ_TYPE\] === EQ_BAND_TYPES\.highPass\) return/);
  });
});

describe('13. the opening card calms (rule 2)', () => {
  const PARTS = /[▸▶ⓘ■]|\b(IN|OUT|FREQ|TYPE|GAIN|Q|SOURCE|EQ|EQ CURVE|PEAK|BELL|GUIDE ME|LAB NOTES|DESIGNED RESPONSE)\b/;
  it('learn ≤ 90 characters, two sentences in all, no control or screen-part names, no "your"', () => {
    const { learn, next } = walk.walkIntro!;
    assert.ok(learn.length <= 90, `${learn.length}`);
    assert.equal(`${learn} ${next}`.split(/(?<=[.!?])\s+/).filter((x) => x.trim()).length, 2);
    assert.doesNotMatch(`${learn} ${next}`, PARTS);
    assert.doesNotMatch(`${learn} ${next}`, /\byour\b/i);
    assert.equal(learn, 'How an equalizer turns one part of a sound up or down, and how wide that change is.');
    assert.equal(next, 'You’ll try it yourself and see each change as it happens.');
  });
  it('the display card says what the drawing shows, true at every setting: three model test tones, one per lane (owner 2026-11-30: one summed wave did not look real), a tone turned up is louder and its wave bigger, one turned down smaller (owner 2026-12-01: a sound gets louder, never taller) (age-13 words, owner 2026-11-30)', () => {
    const display = walk.tour.find((c) => c.id === 'display')!;
    assert.match(display.line, /a steady 1 kHz \(1,000 hertz\) test tone enters at IN and passes the green EQ \(EQUALIZER\) stage to OUT/);
    assert.match(display.line, /Turned up \(a boost\), it is louder and its wave bigger\. Turned down \(a cut\), smaller\./);
    // Rule 34: everyday words first, the term in brackets after; never "lifts" or a bare "cuts".
    assert.doesNotMatch(display.line, /\blifts?\b|\bcuts\b/);
    // RATCHET (rule 34): "lift" never comes back anywhere the student reads.
    const words = [walk.walkIntro!.learn, walk.walkIntro!.next, ...walk.tour.map((c) => c.line), walk.freePlay, ...walk.steps.flatMap((s) => [s.do, s.notice, s.why, s.doneLine ?? '', ...(s.keep ?? []).map((k) => k.hint), ...(s.requires ?? []).map((r) => r.restore)])];
    for (const t of words) assert.doesNotMatch(t, /\blift(s|ed|ing)?\b/i, t);
  });
});
