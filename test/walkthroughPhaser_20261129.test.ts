/**
 * Guided walkthrough, WAVE 1 batch B: the PHASER lab's EXPLORE walk
 * (src/screens/lab/walks/phaserWalk.ts), pinned to the builder guide Part 2H,
 * its batch-B addendum and docs/walkthrough/CALLOUT_RULEBOOK.md, plus what is
 * special to this lab:
 *   • the SWEEP group key holds RATE + DEPTH (SWEEP) (paramControls → sweep;
 *     SWEEP has no readout cell), and DEPTH's walk name is `depthsweep`;
 *   • the readouts run STAGES · CENTER · RES, not in dock order;
 *   • there is no MIX key (MIX is fixed at 50%), so the dips show at every
 *     setting: only "sweeping", "two dips", "IN is flat" and "hold still"
 *     need a requirement;
 *   • the notches are NOT evenly spaced (unlike Flanger's comb): every count
 *     and position a line quotes is recomputed here from the engine's law
 *     (fxLabConfigs phaserResDb, copied below and pinned to the source);
 *   • the CENTER fader lands on whole hertz, and − / + step 1/20 of its log
 *     travel: every done value is reachable by a drag and by − / +.
 * The lab's words are pinned as changed on 2026-11-30 (coordinator-approved
 * content.ts edits: every step's DO says what to tap and pick; the NOTICEs say
 * only what OUT shows, never the DESIGNED RESPONSE caption under the card).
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
/** Source with comments stripped: a name in a comment proves nothing. */
const code = (p: string) => read(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');

const { PHASER_WALK } = await import('../src/screens/lab/walks/phaserWalk.ts');
const { fxWalkFor } = await import('../src/screens/lab/fxWalks.ts');
const { LAB_LESSONS } = await import('../src/features/lab/guidedLessons/content.ts');
const E = await import('../src/features/lab/walkthrough/evaluate.ts');
const F = await import('../src/features/lab/walkthrough/flow.ts');
const T = await import('../src/features/lab/walkthrough/types.ts');
const RQ = await import('../src/features/lab/walkthrough/requires.ts');
const TT = await import('../src/features/lab/walkthrough/tapTargets.ts');
const TO = await import('../src/features/lab/walkthrough/touch.ts');
const SG = await import('../src/features/lab/walkthrough/segue.ts');
const ST = await import('../src/features/lab/screenGuide/types.ts');

const walk = PHASER_WALK!;
type Walk = typeof walk;
type Step = Walk['steps'][number];
type Rule = NonNullable<Step['done']>;
const lower = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');
const asList = <X,>(a: X | X[] | undefined): X[] => (a == null ? [] : Array.isArray(a) ? a : [a]);
const step = (id: string) => walk.steps.find((s) => s.id === id)!;

const CONFIGS = code('src/screens/lab/fxLabConfigs.tsx');
const PHASER = CONFIGS.slice(CONFIGS.indexOf('const phaserConfig: FxLabConfig = {'), CONFIGS.indexOf('export const PhaserLabScreen'));

/** The page's controls by walk name (FxLabScreen fxWalkName: short ?? label). */
const PARAMS = [...PHASER.matchAll(/label: '([^']+)'(?:, short: '([^']+)')?, paramId: P\.(\w+)/g)].map((m) => ({ name: lower(m[2] ?? m[1]), id: m[3] }));
const GROUPS = [...PHASER.matchAll(/id: '([a-z]+)', label: '[A-Z]+', paramIds: \[([^\]]+)\]/g)].map((m) => ({ id: m[1], members: m[2] }));
const BEZEL = [...PHASER.matchAll(/\{ k: '([A-Z]+)', paramId: P\.\w+/g)].map((m) => lower(m[1]));
const grouped = (p: { id: string }) => GROUPS.some((g) => g.members.includes(`P.${p.id}`));
/** What each control can reach, read from the source and pinned here. */
const REACH: Record<string, { min: number; max: number } | number[]> = {
  center: { min: 400, max: 2000 },
  stages: [2, 4, 6, 8],
  rate: [0.1, 0.3, 1, 3],
  depthsweep: [0, 0.5, 1],
  res: [0, 0.3, 0.6],
};
/** The defaults the page opens with. */
const START = { center: 1000, stages: 4, rate: 0.3, depthsweep: 0.5, res: 0.3, source: 'pink', playing: false, tempo: 0 };

/** The engine's law (fxLabConfigs.tsx phaserResDb), pinned to the source in section 0. */
function phaserResDb(fc: number, stages: number, fb: number, f: number): number {
  const fs = 48000;
  const phi = -2 * stages * Math.atan(Math.tan((Math.PI * Math.min(f, 23000)) / fs) / Math.tan((Math.PI * fc) / fs));
  const wv = (2 * Math.PI * f) / fs;
  const ar = Math.cos(phi), ai = Math.sin(phi);
  const dr = 1 - fb * Math.cos(phi - wv), di = -fb * Math.sin(phi - wv);
  const den = Math.max(dr * dr + di * di, 1e-12);
  const yr = (ar * dr + ai * di) / den, yi = (ai * dr - ar * di) / den;
  const hr = 0.5 + 0.5 * yr, hi = 0.5 * yi;
  return 10 * Math.log10(Math.max(hr * hr + hi * hi, 1e-12));
}
/** The dips OUT draws (minima below −6 dB, 20 Hz–20 kHz) and the highest peak between 100 Hz and 10 kHz. */
function response(fc: number, stages: number, fb: number) {
  const n = 4000;
  const pts = [...Array(n + 1).keys()].map((i) => {
    const f = 20 * Math.pow(1000, i / n);
    return [f, phaserResDb(fc, stages, fb, f)] as const;
  });
  const dips: number[] = [];
  for (let i = 1; i < n; i++) if (pts[i][1] < pts[i - 1][1] && pts[i][1] <= pts[i + 1][1] && pts[i][1] < -6) dips.push(pts[i][0]);
  const peak = Math.max(...pts.filter(([f]) => f > 100 && f < 10000).map(([, d]) => d));
  const floor = Math.min(...pts.map(([, d]) => d));
  return { dips, peak, floor };
}

describe('0. the page, read from the source', () => {
  it('the Phaser controls by name, the SWEEP group, its readouts, its sources, no MIX key', () => {
    assert.deepEqual(PARAMS.map((p) => p.name), ['center', 'stages', 'rate', 'depthsweep', 'res']);
    assert.deepEqual(GROUPS.map((g) => g.id), ['sweep']);
    assert.equal(GROUPS[0].members.replace(/\s/g, ''), 'P.rateHz,P.depth');
    assert.deepEqual(BEZEL, ['stages', 'center', 'res']);
    assert.match(PHASER, /fader: \{ min: 400, max: 2000, log: true, snap: Math\.round,/);
    assert.match(PHASER, /choices: \[2, 4, 6, 8\]\.map\(\(s\) => \(\{ label: `\$\{s\}`, value: s \}\)\),\s*initial: 4,/);
    assert.match(PHASER, /\{ label: '0\.1 Hz', value: 0\.1 \},\s*\{ label: '0\.3 Hz', value: 0\.3 \},\s*\{ label: '1 Hz', value: 1 \},\s*\{ label: '3 Hz', value: 3 \},\s*\],\s*initial: 0\.3,/);
    assert.match(PHASER, /label: 'DEPTH \(SWEEP\)'[\s\S]*?\{ label: 'STATIC', value: 0 \},\s*\{ label: '50%', value: 0\.5 \},\s*\{ label: '100%', value: 1\.0 \},\s*\],\s*initial: 0\.5,/);
    assert.match(PHASER, /label: 'RESONANCE', short: 'RES'[\s\S]*?\{ label: '0%', value: 0 \},\s*\{ label: '30%', value: 0\.3 \},\s*\{ label: '60%', value: 0\.6 \},\s*\],\s*initial: 0\.3,/);
    assert.match(PHASER, /initial: 1000,/);
    assert.match(PHASER, /sources: \[SRC_PINK, SRC_WHITE\]/);
    assert.match(PHASER, /\{ paramId: P\.modMix, value: 0\.5 \}/, 'MIX is fixed at 50%: no MIX key');
    assert.match(PHASER, /ignoredBy: \(paramId, v\) => \(paramId === P\.rateHz && v\[P\.depth\] <= 0 \? 'nothing moves at STATIC'/);
  });
  it('the law this file recomputes is the config’s own (phaserResDb), and the drawing is SpectrumFlow at MIX 0.5', () => {
    const src = CONFIGS.slice(CONFIGS.indexOf('function phaserResDb('), CONFIGS.indexOf('const phaserConfig'));
    const mine = phaserResDb.toString();
    for (const line of [
      'const phi = -2 * stages * Math.atan(Math.tan((Math.PI * Math.min(f, 23000)) / fs) / Math.tan((Math.PI * fc) / fs));',
      'const dr = 1 - fb * Math.cos(phi - wv), di = -fb * Math.sin(phi - wv);',
      'const hr = 0.5 + 0.5 * yr, hi = 0.5 * yi;',
    ]) {
      assert.ok(src.includes(line), `config: ${line}`);
      assert.ok(mine.includes(line), `test: ${line}`);
    }
    const anim = code('src/screens/lab/fxAnim.tsx');
    assert.match(anim, /case 'phaser':\s*return \(\s*<SpectrumFlow[\s\S]*?mode="phaser"[\s\S]*?mix=\{0\.5\}/);
  });
  it('the walk is registered for the Phaser lab', () => {
    assert.equal(fxWalkFor('phaser'), walk);
    assert.equal(walk.id, 'phaser.explore');
    assert.equal(walk.title, 'PHASER LAB');
  });
});

/** Every anchor this page has. */
function validAnchors(): Set<string> {
  const s = new Set<string>(['display', 'readouts', 'dock', 'lane', 'tray', 'play']);
  for (const p of PARAMS) {
    if (grouped(p)) s.add(`chip:${p.name}`);
    else {
      s.add(`key:${p.name}`);
      s.add(`lane:${p.name}`);
    }
  }
  for (const g of GROUPS) s.add(`key:${g.id}`);
  s.add('key:src');
  s.add('lane:src');
  for (const b of BEZEL) s.add(`bezel:${b}`);
  for (const g of Object.keys(walk.glass ?? {})) s.add(`glass:${g}`);
  for (const m of code('src/screens/lab/FxLabScreen.tsx').matchAll(/<WalkAnchor id="(well:[A-Za-z]+)"/g)) s.add(m[1]);
  return s;
}
/** …plus what a tap target may name: each options key's chips (DockTray), the source chips, GUIDE ME, the ⓘ. */
function tapAnchors(): Set<string> {
  const s = validAnchors();
  for (const p of PARAMS) if (!grouped(p)) s.add(`chip:${p.name}`);
  s.add('chip:src');
  s.add('guideMe');
  s.add('info');
  return s;
}

describe('1. content', () => {
  const valid = validAnchors();
  it('the Try steps are content.ts’s Phaser steps, word for word, each with a unique id', () => {
    const src = LAB_LESSONS.phaser.steps ?? [];
    assert.equal(walk.steps.length, 5);
    walk.steps.forEach((s: Step, i: number) => {
      assert.equal(s.do, src[i].walkDo ?? src[i].do);
      assert.equal(s.notice, src[i].notice);
      assert.equal(s.why, src[i].why);
    });
    const ids = walk.steps.map((s: Step) => s.id);
    assert.deepEqual(ids, ['phaser.play', 'phaser.center', 'phaser.stages', 'phaser.res', 'phaser.sweep']);
    assert.equal(new Set(ids).size, ids.length);
  });
  it('every anchor names a real key, readout or spot on this page', () => {
    for (const s of walk.steps) for (const a of [...asList(s.anchor), ...asList(s.noticeAnchor)]) assert.ok(valid.has(a), `${s.id}: ${a}`);
    for (const c of walk.tour) for (const a of [...asList(c.anchor), ...(c.introduces ?? [])]) assert.ok(valid.has(a), `${c.id}: ${a}`);
    for (const a of walk.introduces) assert.ok(valid.has(a), a);
  });
  it('RATCHET (addendum): no NOTICE points at a LAB NOTES part (it sits under the card)', () => {
    for (const s of walk.steps) for (const a of asList(s.noticeAnchor ?? s.anchor)) assert.doesNotMatch(a, /^well:/, s.id);
  });
  it('every DO step has a done rule; every value equals a real chip value exactly, or sits in the fader’s range', () => {
    for (const s of walk.steps) {
      assert.ok(s.done, `${s.id}: a DO with no done rule`);
      for (const r of E.ruleLeaves(s.done as Rule)) {
        if ('state' in r) {
          assert.ok(['playing', 'source'].includes(r.state), `${s.id}: ${r.state}`);
          if (r.state === 'source') assert.ok(['pink', 'white'].includes(String(r.eq)), `${s.id}: source ${r.eq}`);
          continue;
        }
        assert.ok('param' in r, `${s.id}: unknown rule`);
        const reach = REACH[r.param];
        assert.ok(reach, `${s.id}: ${r.param} is not a control on this page`);
        if (Array.isArray(reach)) {
          // Exact on a choice key (H4). The one range: step 5's "the dips sweep"
          // gate, DEPTH at 50% or 100%, which is exactly two chips.
          if ('min' in r) {
            assert.equal(s.id, 'phaser.sweep');
            assert.deepEqual(reach.filter((v) => E.leafHolds(r, { [r.param]: v })), [0.5, 1]);
            continue;
          }
          assert.ok('eq' in r, `${s.id}: ${r.param} is a choice key: exact (eq) only (H4)`);
          assert.ok(reach.includes(r.eq as number), `${s.id}: ${r.param} ${r.eq} is not a chip value`);
        } else {
          for (const v of ['near', 'min', 'max', 'show'].map((k) => (r as Record<string, unknown>)[k]).filter((v): v is number => typeof v === 'number')) {
            assert.ok(v >= reach.min && v <= reach.max, `${s.id}: ${r.param} ${v} outside ${reach.min}–${reach.max}`);
          }
        }
      }
    }
  });
  /** Every value the CENTER fader lands on: a drag (whole hertz) and − / + (1/20 of the log travel, clamped). */
  const faderPos = (v: number) => Math.log(v / 400) / Math.log(2000 / 400);
  const faderVal = (p: number) => Math.round(400 * Math.pow(2000 / 400, Math.min(1, Math.max(0, p))));
  const DRAG = [...Array(1601).keys()].map((i) => 400 + i);
  /** − / + from a value, pressed again and again: each step moves 1/20 of the travel from the value it landed on. */
  const NUDGE = (from: number) => {
    const out = [from];
    for (const dir of [-1, 1]) {
      let v = from;
      for (let k = 0; k < 21; k++) out.push((v = faderVal(faderPos(v) + dir * 0.05)));
    }
    return out;
  };
  it('CENTER: the drag’s ends and "1000 Hz" are reachable by a drag and by − / + (checked on screen: 1000 → 852 → 786; held, 400 and 2000)', () => {
    const [down, up] = ((step('phaser.center').done as { all: Rule[] }).all.find((r) => 'seq' in r) as { seq: Rule[] }).seq;
    assert.deepEqual(DRAG.filter((v) => E.leafHolds(down, { center: v })), [400, 401, 402, 403, 404]);
    assert.deepEqual(DRAG.filter((v) => E.leafHolds(up, { center: v })).slice(0, 1), [1980]);
    assert.ok(NUDGE(1000).some((v) => E.leafHolds(down, { center: v })), '− from 1000 reaches the bottom');
    assert.ok(NUDGE(400).some((v) => E.leafHolds(up, { center: v })), '+ from 400 reaches the top');
    assert.deepEqual([faderVal(faderPos(1000) - 0.05), faderVal(faderPos(923) - 0.05), faderVal(faderPos(852) - 0.05)], [923, 852, 786], 'the steps seen on screen');
    const k = E.ruleLeaves(step('phaser.sweep').done as Rule).find((r: Rule) => 'param' in r && r.param === 'center') as Rule;
    assert.ok(NUDGE(2000).some((v) => E.leafHolds(k, { center: v })), '− from 2000 lands 970 Hz (seen on screen), inside ±4 % of 1000');
    assert.ok(NUDGE(400).some((v) => E.leafHolds(k, { center: v })));
    assert.ok(E.leafHolds(k, { center: 1000 }));
    assert.ok(!E.leafHolds(k, { center: 1051 }), '1051 Hz is outside ±4 %: the student takes one more step');
  });
  it('no step waits on NEXT: every NOTICE here is drawn on the display', () => {
    for (const s of walk.steps) assert.equal(s.needsSound, undefined, s.id);
  });
});

describe('2. budgets and wording', () => {
  it('DO / NOTICE / WHY and every Tour line fit the budgets; the end card too', () => {
    for (const s of walk.steps) {
      assert.ok(s.do.length <= T.WALK_BUDGET.do, `${s.id} DO ${s.do.length}`);
      assert.ok(s.notice.length <= T.WALK_BUDGET.notice, `${s.id} NOTICE ${s.notice.length}`);
      assert.ok(s.why.length <= T.WALK_BUDGET.why, `${s.id} WHY ${s.why.length}`);
    }
    for (const c of walk.tour) assert.ok(c.line.length <= T.WALK_BUDGET.tourLine, `${c.id} ${c.line.length}`);
    assert.ok(walk.freePlay.length <= T.WALK_BUDGET.tourLine);
  });
  /** Everything the walk can put on a card. */
  const allTexts = (): { id: string; text: string }[] => [
    { id: 'walkIntro', text: `${walk.walkIntro!.learn} ${walk.walkIntro!.next}` },
    ...walk.tour.flatMap((c) => [{ id: `tour.${c.id}`, text: c.line }, ...(c.requires ?? []).map((r) => ({ id: `tour.${c.id}.restore`, text: r.restore }))]),
    ...walk.steps.flatMap((s) => [
      { id: `${s.id}.do`, text: s.do },
      { id: `${s.id}.notice`, text: s.notice },
      { id: `${s.id}.why`, text: s.why },
      { id: `${s.id}.doneLine`, text: s.doneLine ?? '' },
      ...(s.keep ?? []).map((k, i) => ({ id: `${s.id}.keep${i}`, text: k.hint })),
      ...(s.requires ?? []).map((r, i) => ({ id: `${s.id}.restore${i}`, text: r.restore })),
    ]),
    { id: 'freePlay', text: walk.freePlay },
  ];
  it('house copy: no "N of total", no "your" for what is not met, no "recommend", American spelling, no fix-it "if it does not"', () => {
    const CONDITIONAL = /\bif (it|they|that|this|the \w+) (does|do|is|are|reads?|shows?)( not|n[’']t)\b|\bif not\b|\botherwise\b|\bunless\b/i;
    for (const t of allTexts()) {
      assert.doesNotMatch(t.text, /\b\d+ of \d+\b/, t.id);
      assert.doesNotMatch(t.text, /\brecommend/i, t.id);
      assert.doesNotMatch(t.text, /\bcolour|\bgrey\b|\bbehaviour|\bcentre\b|\bmetre\b/i, t.id);
      assert.doesNotMatch(t.text, CONDITIONAL, `${t.id}: ${t.text}`);
    }
    // The walk's own lines (not the lab's steps) never say "your".
    for (const t of allTexts().filter((x) => !/\.(do|notice|why)$/.test(x.id))) assert.doesNotMatch(t.text, /\byour\b/i, t.id);
  });
  it('glass boxes sit inside the display (0–1); OUT and IN are measured from SpectrumFlow', () => {
    for (const [k, b] of Object.entries(walk.glass ?? {}) as [string, { x: number; y: number; w: number; h: number }][]) {
      assert.ok(b.x >= 0 && b.y >= 0 && b.w > 0 && b.h > 0 && b.x + b.w <= 1.0001 && b.y + b.h <= 1.0001, k);
    }
    const anim = code('src/screens/lab/fxAnim.tsx');
    const spec = anim.slice(anim.indexOf('function SpectrumFlow('), anim.indexOf('function SpectrumFlow(') + 2000);
    assert.match(spec, /const inX1 = stageX - 18;/);
    assert.match(spec, /const outX0 = stageX \+ 14;/);
    assert.match(anim, /const STAGE_FRAC = 0\.42;/);
    assert.ok(walk.glass!.in.x + walk.glass!.in.w <= 0.42 && walk.glass!.out.x >= 0.42, 'IN left of the stage, OUT right of it');
  });
});

describe('3. tour: one card per thing on screen, in screen order', () => {
  const controlOf = (a: string) => (a === 'play' ? 'play' : a.replace(/^(key|lane|chip):/, ''));
  const LABEL: Record<string, RegExp> = { center: /CENTER/, stages: /STAGES/, sweep: /SWEEP/, res: /RES/, src: /SOURCE/, play: /play button/, display: /display/i };
  const word = (a: string) => LABEL[a === 'display' ? 'display' : controlOf(a.replace(/^bezel:/, ''))] ?? /$^/;
  it('every dock key, every readout and the display is introduced, each by a card that names it', () => {
    const need = ['display', 'play', 'lane:center', 'key:center', 'key:stages', 'key:sweep', 'key:res', 'key:src', ...BEZEL.map((b) => `bezel:${b}`)];
    for (const n of need) assert.ok(walk.introduces.includes(n as never), `${n} is not introduced`);
    for (const a of walk.introduces) {
      const ok = walk.tour.some((c) => (c.introduces ?? []).includes(a) && word(a).test(c.line));
      assert.ok(ok, `${a}: no card names it`);
    }
  });
  it('one card per dock control, in dock order, then ▶; never one card for the whole dock', () => {
    const cards = walk.tour.filter((c) => (c.introduces ?? []).some((a) => /^(key:|lane:|play$)/.test(a)));
    assert.deepEqual(cards.map((c) => controlOf((c.introduces ?? [])[0])), ['center', 'stages', 'sweep', 'res', 'src', 'play']);
    assert.deepEqual(walk.tour.map((c) => c.id), ['display', 'readouts', 'center', 'stages', 'sweep', 'res', 'src', 'play']);
    for (const c of walk.tour) assert.ok(!asList(c.anchor).includes('dock'), c.id);
  });
  it('the readouts card names them in the bezel’s own order: STAGES, CENTER, RES', () => {
    const line = walk.tour.find((c) => c.id === 'readouts')!.line;
    assert.ok(line.indexOf('STAGES') < line.indexOf('CENTER') && line.indexOf('CENTER') < line.indexOf('RES'));
    assert.deepEqual(walk.tour.find((c) => c.id === 'readouts')!.introduces, ['bezel:stages', 'bezel:center', 'bezel:res']);
  });
  it('RATCHET: CENTER’s key and slider are ONE card that pulses the slider; no two cards in a row ask for the same action', () => {
    const center = walk.tour.filter((c) => (c.introduces ?? []).some((a) => controlOf(a) === 'center'));
    assert.equal(center.length, 1);
    assert.deepEqual([...(center[0].introduces ?? [])].sort(), ['key:center', 'lane:center']);
    assert.deepEqual(center[0].tapTargets, ['lane:center']);
    assert.doesNotMatch(center[0].line, /Tap CENTER/, 'CENTER is already on the slider');
    const action = (c: (typeof walk.tour)[number]) => [...new Set((c.tapTargets ?? []).map(controlOf))].sort().join('|');
    for (let i = 1; i < walk.tour.length; i++) {
      const a = action(walk.tour[i - 1]);
      if (a) assert.notEqual(action(walk.tour[i]), a, `${walk.tour[i - 1].id} → ${walk.tour[i].id}`);
    }
  });
  it('the connection: each control card lights its readout (where it has one) and the part of the display it changes', () => {
    const lit = (id: string) => asList(walk.tour.find((c) => c.id === id)!.anchor);
    for (const [id, cell] of [['center', 'bezel:center'], ['stages', 'bezel:stages'], ['res', 'bezel:res']]) assert.ok(lit(id).includes(cell as never), `${id} → ${cell}`);
    for (const id of ['center', 'stages', 'sweep', 'res']) assert.ok(lit(id).includes('glass:out' as never), `${id} → OUT`);
    assert.ok(lit('src').includes('glass:in' as never), 'SOURCE → IN');
    for (const s of walk.steps) assert.ok(asList(s.anchor).some((a) => /^glass:/.test(a) || a === 'display'), `${s.id}: no part of the display`);
    for (const s of walk.steps) assert.ok(asList(s.noticeAnchor ?? s.anchor).some((a) => /^(glass:|bezel:|key:)/.test(a) || a === 'display'), `${s.id}: NOTICE points at nothing on screen`);
  });
  it('the SWEEP group: RATE and DEPTH (SWEEP) changes light the SWEEP key and OUT; ▶ and SOURCE their own', () => {
    assert.equal(TO.paramControl(walk, 'rate'), 'sweep');
    assert.equal(TO.paramControl(walk, 'depthsweep'), 'sweep');
    assert.equal(TO.paramControl(walk, 'source'), 'src');
    assert.equal(TO.paramControl(walk, 'playing'), 'play');
    assert.deepEqual(TO.touchSpots(walk, TO.paramControl(walk, 'depthsweep')).sort(), ['glass:out', 'key:sweep']);
    for (const c of ['lane:center', 'key:center', 'key:stages', 'key:sweep', 'key:res', 'key:src', 'play']) {
      assert.ok(TO.watchSpots(walk, c).some((a: string) => /^(glass:|bezel:)/.test(a)), `${c}: no watch spot`);
    }
  });
});

describe('4. tap targets: named, registered, in word order', () => {
  const ok = tapAnchors();
  const texts = (): { id: string; text: string; taps: string[] }[] => [
    { id: 'intro', text: `${walk.walkIntro!.learn} ${walk.walkIntro!.next}`, taps: walk.introTapTargets ?? [] },
    ...walk.tour.map((c) => ({ id: `tour.${c.id}`, text: c.line, taps: c.tapTargets ?? [] })),
    ...walk.steps.map((s) => ({ id: s.id, text: [...(s.keep ?? []).map((k) => k.hint), s.do].join(' '), taps: s.tapTargets ?? [] })),
    ...walk.steps.flatMap((s) => (s.requires ?? []).map((r, i) => ({ id: `${s.id}.restore${i}`, text: r.restore, taps: (r.tap ?? []) as string[] }))),
    { id: 'free', text: `${walk.freePlay} ${ST.SCREEN_INTRO_WALK_NOTE}`, taps: walk.freeTapTargets ?? [] },
  ];
  /** The words a target goes by on screen. */
  const WORDS: Record<string, RegExp> = {
    center: /CENTER/, stages: /STAGES|\b[2468]\b/, sweep: /SWEEP|RATE|DEPTH/, rate: /RATE/, depthsweep: /DEPTH/, res: /RES|\d+%/,
    src: /SOURCE|PINK NOISE|WHITE NOISE/, play: /play button/, guideMe: /GUIDE ME/, info: /ⓘ/,
  };
  it('RATCHET: every text that says tap / pick / open / switch / slide / drag declares tap targets; each is a registered anchor', () => {
    for (const t of texts()) {
      if (TT.TAP_WORDS.test(t.text)) assert.ok(t.taps.length > 0, `${t.id}: no tapTargets`);
      for (const a of t.taps) assert.ok(ok.has(a), `${t.id}: ${a} is not a registered anchor`);
    }
    assert.equal(walk.introTapTargets, undefined, 'the calm opening card names no control');
    assert.deepEqual(walk.freeTapTargets, ['guideMe', 'info']);
  });
  it('RATCHET: every tap target is a control the words name, in the order they name them', () => {
    for (const t of texts()) {
      let at = -1;
      for (const a of t.taps) {
        const re = WORDS[TT.tapName(a)];
        assert.ok(re, `${t.id}: ${a} has no word`);
        const m = re.exec(t.text.slice(Math.max(0, at)));
        assert.ok(m, `${t.id}: ${a} is not named (after position ${at})`);
        at = Math.max(0, at) + m.index;
      }
    }
  });
  it('the tour cards pulse their own key; the steps pulse key → chip → next key', () => {
    for (const c of walk.tour.filter((x) => x.id !== 'display' && x.id !== 'readouts')) assert.deepEqual(c.tapTargets, (c.introduces ?? []).slice(0, 1), c.id);
    assert.deepEqual(step('phaser.play').tapTargets, ['key:src', 'chip:src', 'play']);
    assert.deepEqual(step('phaser.center').tapTargets, ['key:stages', 'chip:stages', 'key:sweep', 'chip:depthsweep', 'key:res', 'chip:res', 'lane:center']);
    assert.deepEqual(step('phaser.stages').tapTargets, ['key:stages', 'chip:stages']);
    assert.deepEqual(step('phaser.res').tapTargets, ['key:stages', 'chip:stages', 'key:res', 'chip:res']);
    assert.deepEqual(step('phaser.sweep').tapTargets, ['lane:center', 'key:sweep', 'chip:depthsweep', 'chip:rate']);
  });
  const now = (id: string, st: Record<string, unknown>, tray: string | null = null) => {
    const s = step(id);
    return TT.pulseTargets(s.tapTargets!, { walk, rule: s.done, keep: (s.keep ?? []).map((k) => k.rule), state: { ...START, ...st }, used: new Set<string>(), tray }, () => true);
  };
  it('the pulse walks the DO one target at a time, skipping what is already right (checked on screen: STAGES 4 and RES 30% are skipped on step 2)', () => {
    // Step 2 from the start settings: STAGES 4 and RES 30% already hold, so SWEEP pulses first.
    assert.deepEqual(now('phaser.center', {}), ['key:sweep']);
    assert.deepEqual(now('phaser.center', {}, 'sweep'), ['chip:depthsweep'], '…then the DEPTH (SWEEP) row in the open tray');
    assert.deepEqual(now('phaser.center', { depthsweep: 0 }), ['lane:center']);
    assert.deepEqual(now('phaser.center', { stages: 8, depthsweep: 0 }), ['key:stages']);
    // Step 4 from step 3's end (STAGES 8): STAGES first, then RES.
    assert.deepEqual(now('phaser.res', { stages: 8 }), ['key:stages']);
    assert.deepEqual(now('phaser.res', { stages: 4 }), ['key:res']);
    // Step 5: CENTER first, then SWEEP.
    assert.deepEqual(now('phaser.sweep', { center: 2000, depthsweep: 0 }), ['lane:center']);
    assert.deepEqual(now('phaser.sweep', { depthsweep: 0 }), ['key:sweep']);
  });
  it('engine gap E1 FIXED (2026-11-30): once DEPTH has passed 50% then 100% (the runner’s seq progress), the RATE row gets its turn', () => {
    const s = step('phaser.sweep');
    const check = E.createDoneCheck(s.done!);
    let st: Record<string, unknown> = { ...START, depthsweep: 0 };
    check.prime(st as never);
    const go = (o: Record<string, unknown>) => {
      st = { ...st, ...o };
      check.update(st as never);
    };
    const pulse = (tray: string | null) =>
      TT.pulseTargets(s.tapTargets!, { walk, rule: s.done, keep: (s.keep ?? []).map((k) => k.rule), state: st as never, used: new Set<string>(), tray, passed: new Set(check.passed()) }, () => true);
    go({ depthsweep: 0.5 });
    assert.deepEqual(pulse('sweep'), ['chip:depthsweep'], '50% done, 100% still to pick');
    go({ depthsweep: 1 });
    assert.deepEqual(pulse('sweep'), ['chip:rate'], 'DEPTH passed both: RATE is next');
    // Without the runner's progress the seq never counts (its ends never hold at once).
    assert.deepEqual(now('phaser.sweep', { depthsweep: 1 }, 'sweep'), ['chip:depthsweep']);
  });
});

describe('5. the text is always true for what is on screen', () => {
  it('every step and card declares what its words need (an empty list = checked, needs nothing)', () => {
    for (const s of walk.steps) assert.ok(Array.isArray(s.requires), s.id);
    for (const c of walk.tour) assert.ok(Array.isArray(c.requires), c.id);
  });
  it('the engine’s law behind every count and position the lines quote', () => {
    // STAGES N → N ÷ 2 dips at every CENTER, at STATIC and across the 50 % sweep (×/÷ 2), every RES.
    for (const fb of [0, 0.3, 0.6]) {
      for (const n of [2, 4, 6, 8]) {
        for (const fc of [200, 250, 400, 500, 707, 1000, 1414, 2000, 2828, 4000]) {
          assert.equal(response(fc, n, fb).dips.length, n / 2, `RES ${fb}, ${n} stages, corner ${fc} Hz`);
        }
      }
    }
    // 4 stages, RES 30 %: one dip either side of CENTER (418 Hz and 2.5 kHz at 1000 Hz).
    const at1k = response(1000, 4, 0.3).dips;
    assert.ok(Math.abs(at1k[0] - 418) < 5 && Math.abs(at1k[1] - 2509) < 30, JSON.stringify(at1k));
    for (const fc of [400, 1000, 2000]) {
      const [a, b] = response(fc, 4, 0.3).dips;
      assert.ok(a < fc && b > fc, `${fc}: one either side`);
    }
    // The peaks: RES 0 % on the dotted line, 30 % ≈ +1.7 dB, 60 % ≈ +4.9 dB ("about 5 dB" on the RES card); the dips get shallower.
    const r0 = response(1000, 4, 0), r3 = response(1000, 4, 0.3), r6 = response(1000, 4, 0.6);
    assert.ok(Math.abs(r0.peak) < 0.2 && Math.abs(r3.peak - 1.7) < 0.1 && Math.abs(r6.peak - 4.9) < 0.1, `${r0.peak} ${r3.peak} ${r6.peak}`);
    assert.ok(r0.floor < r3.floor && r3.floor < r6.floor, 'RES makes the dips shallower');
  });
  it('step 1: "IN is flat" (PINK NOISE), "two dips" (STAGES 4), "sweeping" (DEPTH off STATIC)', () => {
    const s1 = step('phaser.play');
    assert.match(s1.notice, /IN is flat/);
    assert.match(s1.notice, /two dips/);
    assert.match(s1.notice, /sweeping/);
    assert.doesNotMatch(s1.notice, /unevenly/, 'two dips sit evenly either side of CENTER on the octave scale');
    assert.equal(response(1000, 4, 0.3).dips.length, 2);
    assert.deepEqual((s1.requires ?? []).map((r) => r.rule), [{ state: 'source', eq: 'pink' }, { param: 'stages', eq: 4 }, { param: 'depthsweep', min: 0.5 }]);
    assert.deepEqual(RQ.stepDoNow(s1, START).lead, []);
    assert.deepEqual(RQ.stepDoNow(s1, { ...START, stages: 2, depthsweep: 0, source: 'white' }).lead, [
      'First, tap STAGES and pick 4.',
      'Then tap SWEEP and, under DEPTH (SWEEP), pick 50% or 100%.',
    ], 'checked on screen 2026-11-30 (SOURCE is the task, not a precondition)');
  });
  it('step 1’s NOTICE on step 2’s card: STATIC is step 2’s task, so "sweeping" is not judged there; a stray WHITE NOISE still is', () => {
    const v = { kind: 'do', at: 0, step: step('phaser.center'), n: 2, notice: { step: step('phaser.play'), n: 1, done: true } } as Parameters<typeof RQ.viewRestore>[0];
    assert.equal(RQ.viewRestore(v, { ...START, depthsweep: 0, playing: true }), null);
    assert.deepEqual(RQ.viewRestore(v, { ...START, depthsweep: 0, playing: true, source: 'white' })?.lines, ['Tap SOURCE and pick PINK NOISE.']);
  });
  it('step 3 counts the dips only while they hold still: STATIC leads as "First, …" (checked on screen) and stays judged on step 4’s card', () => {
    const s3 = step('phaser.stages');
    assert.deepEqual(RQ.stepDoNow(s3, { ...START, depthsweep: 0.5 }).lead, ['First, tap SWEEP and, under DEPTH (SWEEP), pick STATIC.']);
    assert.deepEqual(RQ.stepDoNow(s3, { ...START, depthsweep: 0 }).lead, []);
    assert.ok(!RQ.nextTaskBreaks(s3.requires![0], step('phaser.res')), 'step 4 leaves DEPTH alone');
  });
  it('steps 2–4: each NOTICE says only what OUT shows at the step’s end (content.ts 2026-11-30)', () => {
    assert.equal(step('phaser.center').notice, 'On the OUT side the two dips move up together, one on each side of CENTER.');
    assert.doesNotMatch(step('phaser.center').notice, /1000 Hz|kHz/, 'the task ends at 2000 Hz');
    assert.equal(step('phaser.stages').notice, 'OUT shows 1, 2, 3, then 4 dips. That is one more dip for every two stages.');
    for (const s of walk.steps) assert.doesNotMatch(s.notice, /DESIGNED RESPONSE|caption/, s.id);
    const n4 = step('phaser.res').notice;
    assert.match(n4, /a little at 30% and about 5 dB at 60%\. The dips get shallower/);
    assert.doesNotMatch(n4, /sweep/, 'DEPTH is still STATIC from steps 2–3: nothing sweeps');
  });
  it('step 5: "one octave up and down … At 100% they swing two octaves" holds at every CENTER (the corner swings ×/÷ 2^(2·DEPTH)), so it needs nothing', () => {
    const s5 = step('phaser.sweep');
    assert.match(s5.notice, /At 50% the dips swing one octave up and down \(to double and half the frequency\)\. At 100% they swing two octaves\./);
    assert.deepEqual(s5.requires, []);
    for (const fc of [400, 1000, 2000]) {
      const low = (c: number) => response(c, 4, 0.3).dips[0];
      for (const [depth, oct] of [[0.5, 1], [1, 2]] as const) {
        const up = Math.log2(low(fc * Math.pow(2, 2 * depth)) / low(fc));
        const down = Math.log2(low(fc) / low(fc * Math.pow(2, -2 * depth)));
        // The corner swings exactly; the dips follow within 0.2 octave (the
        // 48 kHz bilinear warp stretches the top: 2.18 octaves up at CENTER 2000, 100%).
        assert.ok(Math.abs(up - oct) < 0.25 && Math.abs(down - oct) < 0.25, `CENTER ${fc}, DEPTH ${depth}: ${up.toFixed(2)} / ${down.toFixed(2)} octaves`);
      }
    }
    const free = { kind: 'free', at: 99, notice: { step: s5, n: 5, done: true } } as Parameters<typeof RQ.viewRestore>[0];
    assert.equal(RQ.viewRestore(free, { ...START, center: 852 }), null, 'a moved CENTER no longer needs a restore line');
  });
  it('RATCHET: every step counts only with its requirements met (flow.ts stepRule)', () => {
    for (const s of walk.steps) {
      const rule = JSON.stringify(F.stepRule(s));
      for (const r of s.requires ?? []) assert.ok(rule.includes(JSON.stringify(r.rule)), `${s.id}: ${JSON.stringify(r.rule)}`);
    }
  });
  it('the Tour assumes nothing: with MIX fixed at 50% every STAGES value draws a dip, whatever the sweep, RES or source', () => {
    for (const c of walk.tour) assert.deepEqual(c.requires, [], c.id);
    for (const n of [2, 4, 6, 8]) for (const fb of [0, 0.3, 0.6]) assert.ok(response(1000, n, fb).dips.length >= 1);
  });
  it('every restore control is a real anchor', () => {
    const ok = tapAnchors();
    for (const r of [...walk.steps.flatMap((s) => s.requires ?? []), ...walk.tour.flatMap((c) => c.requires ?? [])]) for (const a of r.tap ?? []) assert.ok(ok.has(a), a);
  });
});

describe('6. the whole walk, done as a student does it, from the start settings', () => {
  const items = F.walkItems(walk);
  const first = items.findIndex((it: { kind: string }) => it.kind === 'step');
  type V = { kind: string; n?: number; notice?: { n: number } };
  it('each step completes from where the one before leaves it, in order, then Free play (as walked on screen 2026-11-30)', () => {
    let s: Record<string, number | string | boolean> = { ...START };
    const r = F.createWalkRunner(walk, s, first);
    const go = (o: Record<string, number | string | boolean>) => {
      s = { ...s, ...o };
      r.setState(s);
    };
    const n = () => (r.view() as V).n;
    assert.equal(n(), 1);
    go({ playing: true });
    assert.equal(n(), 2, 'PINK NOISE is the start source: ▶ alone does step 1');
    go({ center: 400 });
    assert.equal(n(), 2, 'the drag before STATIC does not count: "then drag"');
    go({ center: 1000 });
    go({ depthsweep: 0 });
    go({ center: 400 });
    assert.equal(n(), 2);
    go({ center: 2000 });
    assert.equal(n(), 3);
    for (const v of [2, 4, 6]) go({ stages: v });
    assert.equal(n(), 3);
    go({ stages: 8 });
    assert.equal(n(), 4);
    go({ res: 0 });
    go({ res: 0.3 });
    go({ res: 0.6 });
    assert.equal(n(), 4, 'STAGES is still 8: "Back on 4 STAGES" first');
    go({ stages: 4 });
    go({ res: 0 });
    go({ res: 0.3 });
    go({ res: 0.6 });
    assert.equal(n(), 5);
    go({ depthsweep: 0.5 });
    go({ depthsweep: 1 });
    assert.equal(n(), 5, 'CENTER is still 2000 Hz: "Set CENTER to 1000 Hz, then …"');
    go({ center: 968 });
    go({ depthsweep: 0.5 });
    go({ depthsweep: 1 });
    for (const v of [0.1, 0.3, 1]) go({ rate: v });
    assert.equal(n(), 5);
    go({ rate: 3 });
    assert.equal((r.view() as V).kind, 'free');
  });
  it('step 5: RATE tried at STATIC (grayed, nothing moves) does not count', () => {
    const at5 = items.findIndex((it: { kind: string; step?: { id: string } }) => it.kind === 'step' && it.step?.id === 'phaser.sweep');
    let s: Record<string, number | string | boolean> = { ...START, depthsweep: 0 };
    const r = F.createWalkRunner(walk, s, at5);
    for (const v of [0.1, 0.3, 1, 3]) {
      s = { ...s, rate: v };
      r.setState(s);
    }
    s = { ...s, depthsweep: 0.5 };
    r.setState(s);
    s = { ...s, depthsweep: 1 };
    r.setState(s);
    assert.equal((r.view() as V).n, 5, 'the RATE tries at STATIC did not count');
    for (const v of [0.1, 0.3, 1, 3]) {
      s = { ...s, rate: v };
      r.setState(s);
    }
    assert.equal((r.view() as V).kind, 'free');
  });
  it('step 2: the slider is judged on release, then the 1 s beat', () => {
    const at2 = items.findIndex((it: { kind: string; step?: { id: string } }) => it.kind === 'step' && it.step?.id === 'phaser.center');
    let s: Record<string, number | string | boolean> = { ...START, depthsweep: 0 };
    const r = F.createWalkRunner(walk, s, at2, { deferDone: true });
    const g = SG.createDoneGate(() => r);
    const feed = (o: Record<string, number>, dragging: boolean, t: number) => {
      s = { ...s, ...o };
      return g.change(s, dragging, t);
    };
    assert.equal(feed({ center: 400 }, true, 0), 'held');
    assert.equal(feed({}, false, 10), 'none', 'the first end alone is not the task');
    assert.equal(feed({ center: 2000 }, true, 20), 'held', 'never mid-drag');
    assert.equal(feed({}, false, 30), 'done');
    assert.equal(g.tick(1029), false);
    assert.equal(g.tick(1030), true);
    assert.equal((r.view() as V).n, 3);
  });
  it('Show me: every step but ▶ can be shown, through the page’s own setters', () => {
    const setters = Object.fromEntries([...PARAMS.map((p) => p.name), 'source'].map((n) => [n, { set: () => {} }]));
    const showable = walk.steps.filter((s) => s.done && E.ruleShowable(s.done, setters)).map((s) => s.id);
    assert.deepEqual(showable, ['phaser.center', 'phaser.stages', 'phaser.res', 'phaser.sweep']);
    assert.deepEqual(E.showMePlan(step('phaser.center').done as Rule, START), [
      { param: 'depthsweep', value: 0 },
      { param: 'center', value: 400 },
      { param: 'center', value: 2000 },
    ]);
  });
  it('step 5 Show me: CENTER first, then DEPTH 50% → 100%, then every RATE in turn (the gate’s `show: 0.5` is the DO’s first pick)', () => {
    assert.deepEqual(E.showMePlan(step('phaser.sweep').done as Rule, { ...START, center: 2000, depthsweep: 0 }), [
      { param: 'center', value: 1000 },
      { param: 'depthsweep', value: 0.5 },
      { param: 'depthsweep', value: 0.5 },
      { param: 'depthsweep', value: 1 },
      { param: 'rate', value: 0.1 },
      { param: 'rate', value: 0.3 },
      { param: 'rate', value: 1 },
      { param: 'rate', value: 3 },
    ]);
  });
});

describe('7. words: every instruction names what to tap, what opens, what to pick, exactly as drawn', () => {
  /** Every option label the Phaser page draws. */
  const LABELS = new Set<string>([...PHASER.matchAll(/\{ label: '([^']+)', value:/g)].map((m) => m[1]));
  for (const n of [2, 4, 6, 8]) LABELS.add(String(n));
  const cfg = code('src/screens/lab/fxLabConfigs.tsx');
  assert.match(cfg, /const SRC_PINK = \{ label: 'PINK NOISE'/);
  assert.match(cfg, /const SRC_WHITE = \{ label: 'WHITE NOISE'/);
  LABELS.add('PINK NOISE');
  LABELS.add('WHITE NOISE');
  /** Option-like words in a walk-written instruction. */
  const quoted = (t: string): string[] => [...t.replace(/\b400 to 2000 Hz\b|\b1000 Hz\b|\b5 dB\b/g, '').matchAll(/STATIC|\d+(?:\.\d+)? Hz|\d+%|PINK NOISE|WHITE NOISE/g)].map((m) => m[0]);
  const texts = () => [
    ...walk.tour.map((c) => ({ id: `tour.${c.id}`, text: c.line, tray: ['stages', 'sweep', 'res', 'src'].includes(c.id) })),
    ...walk.tour.flatMap((c) => (c.requires ?? []).map((r) => ({ id: `tour.${c.id}.restore`, text: r.restore, tray: false }))),
    ...walk.steps.flatMap((s) => (s.requires ?? []).map((r) => ({ id: `${s.id}.restore`, text: r.restore, tray: false }))),
  ];
  it('RATCHET: a tour card that opens a row says so, and says what to pick', () => {
    for (const t of texts().filter((x) => x.tray)) {
      assert.match(t.text, /\b(A row|Two rows) of settings opens?\b/, `${t.id}: does not say what opens`);
      // Age-13 pass (rule 34): "A row of settings opens. Pick …" is its own sentence.
      assert.match(t.text, /\b[Pp]ick\b/, `${t.id}: does not say what to pick`);
    }
    // Every chip of each key, never a compressed range.
    assert.match(walk.tour.find((c) => c.id === 'stages')!.line, /Pick 2, 4, 6 or 8/);
    assert.match(walk.tour.find((c) => c.id === 'sweep')!.line, /Pick RATE 0\.1, 0\.3, 1 or 3 Hz \(speed\), and DEPTH \(SWEEP\) STATIC, 50% or 100% \(how far\)/);
    assert.match(walk.tour.find((c) => c.id === 'res')!.line, /Pick 0%, 30% or 60%/);
    assert.match(walk.tour.find((c) => c.id === 'src')!.line, /Pick PINK NOISE or WHITE NOISE/);
  });
  it('RATCHET: every option label a walk line quotes is drawn on the page, character for character', () => {
    for (const t of texts()) for (const q of quoted(t.text)) assert.ok(LABELS.has(q) || /^\d+(\.\d+)?$/.test(q.replace(/ Hz$/, '')), `${t.id}: "${q}" is not a label on the page`);
    for (const t of texts()) for (const q of quoted(t.text).filter((x) => /%$|STATIC/.test(x))) assert.ok(LABELS.has(q), `${t.id}: "${q}"`);
  });
  it('RATCHET (addendum): a line naming RATE or DEPTH says to tap the SWEEP key first (the steps’ DOs included)', () => {
    for (const t of [...texts(), ...walk.steps.map((s) => ({ id: `${s.id}.do`, text: s.do }))]) {
      if (!/\b(RATE|DEPTH)\b/.test(t.text) || /^Tap SWEEP\./.test(t.text)) continue;
      if (/\bpick\b/.test(t.text)) assert.match(t.text, /tap SWEEP and, under (RATE|DEPTH \(SWEEP\)), pick/i, t.id);
    }
  });
  it('action → result: the tap first, then (its own sentence) what changes and where to look', () => {
    for (const c of walk.tour.filter((x) => ['center', 'stages', 'sweep', 'res', 'src'].includes(x.id))) {
      assert.match(c.line, c.id === 'center' ? /Drag the slider/ : /^Tap [A-Z]+\b/, c.id);
      assert.ok(c.line.split(/(?<=\.)\s+/).length >= 2, `${c.id}: the result is its own sentence`);
      assert.match(c.line, /OUT|IN/, `${c.id}: says where to look`);
    }
  });
  it('the effect described accurately, checked against EVERY option (addendum)', () => {
    // RES: 0% sits ON the line (never "the peaks rise" for every option).
    assert.match(walk.tour.find((c) => c.id === 'res')!.line, /At 0% the peaks between the dips at OUT sit on the dotted line\. At 60% they are about 5 dB \(decibels\) above it/);
    // STAGES: a law, not a count for every setting (at 100% with CENTER 400 the 8-stage low dip can drop under 20 Hz).
    assert.equal(response(100, 8, 0.3).dips.length, 3, 'why the STAGES card gives no fixed count');
    assert.match(walk.tour.find((c) => c.id === 'stages')!.line, /Every two stages add one dip/);
    // The display card: a dip is a cancellation of the shifted sound against the dry sound, never a delay or an echo.
    const display = walk.tour.find((c) => c.id === 'display')!.line;
    assert.match(display, /dips below the dotted input line\. There the shifted sound cancels the original \(dry\) sound/);
    assert.doesNotMatch(allWalkLines(), /\b(delay|delayed|echo|copy)\b/i);
  });
  /** The lines this walk writes itself (not the lab's steps). */
  function allWalkLines(): string {
    return [walk.walkIntro!.learn, walk.walkIntro!.next, ...walk.tour.map((c) => c.line), ...walk.steps.map((s) => s.doneLine ?? ''), ...walk.steps.flatMap((s) => (s.requires ?? []).map((r) => r.restore)), walk.freePlay].join(' ');
  }
});

describe('8. the opening card, abbreviations, done lines', () => {
  const PARTS = /[▸▶ⓘ■]|\b(IN|OUT|CENTER|STAGES|SWEEP|RATE|DEPTH|RES|RESONANCE|SOURCE|PINK|WHITE|STATIC|GUIDE ME|LAB NOTES|DESIGNED RESPONSE)\b/;
  it('RATCHET: the opening card calms: learn ≤ 90 characters, two sentences, no control or screen-part names', () => {
    const { learn, next } = walk.walkIntro!;
    assert.ok(learn.length <= 90, `${learn.length}`);
    assert.equal(`${learn} ${next}`.split(/(?<=[.!?])\s+/).filter((x) => x.trim()).length, 2);
    assert.doesNotMatch(`${learn} ${next}`, PARTS);
    assert.doesNotMatch(`${learn} ${next}`, /\byour\b/i);
    assert.match(next, /^You’ll set the sweep yourself/);
  });
  const map = walk.abbreviations ?? {};
  const TOKEN: Record<string, RegExp> = { dB: /\bdB\b/, RES: /\bRES\b/, Hz: /\bHz\b/, LFO: /\bLFO\b/, kHz: /\bkHz\b/ };
  const explained = (t: string, abbr: string) => t.includes(`(${map[abbr]})`) || t.includes(`${abbr} (${map[abbr]}`) || t.includes(`= ${map[abbr]}`);
  const inOrder = (): { id: string; text: string }[] => [
    { id: 'opening', text: `${walk.walkIntro!.learn} ${walk.walkIntro!.next}` },
    ...walk.tour.map((c) => ({ id: `tour.${c.id}`, text: c.line })),
    ...walk.steps.flatMap((s) => [
      ...(s.keep ?? []).map((k, i) => ({ id: `${s.id}.keep${i + 1}`, text: k.hint })),
      { id: `${s.id}.do`, text: s.do },
      { id: `${s.id}.done`, text: s.doneLine ?? '' },
      { id: `${s.id}.notice`, text: s.notice },
      { id: `${s.id}.why`, text: s.why },
    ]),
    { id: 'free', text: `${walk.freePlay} ${ST.SCREEN_INTRO_WALK_NOTE}` },
  ];
  const anyTime = () => [...walk.tour.flatMap((c) => (c.requires ?? []).map((r) => ({ id: `tour.${c.id}.restore`, text: r.restore }))), ...walk.steps.flatMap((s) => (s.requires ?? []).map((r) => ({ id: `${s.id}.restore`, text: r.restore })))];
  it('the map: dB (decibels), RES (RESONANCE), Hz (hertz), LFO (low-frequency oscillator)', () => {
    assert.deepEqual(map, { dB: 'decibels', RES: 'RESONANCE', Hz: 'hertz', LFO: 'low-frequency oscillator' });
  });
  it('RATCHET: the first card that uses each short form writes it out; a line that can show any time always does', () => {
    for (const abbr of Object.keys(map)) {
      const first = inOrder().find((t) => TOKEN[abbr].test(t.text));
      if (!first) continue;
      assert.ok(explained(first.text, abbr), `${abbr} first appears on ${first.id} without (${map[abbr]})`);
    }
    assert.equal(inOrder().find((t) => TOKEN.kHz.test(t.text)), undefined, 'no "kHz" anywhere in the walk (step 2 NOTICE changed 2026-11-30)');
    // Each is written out by the walk BEFORE the lab's own words use it: dB on the RES card (step 4 NOTICE), LFO on the SWEEP card (step 5 WHY), RES on the readouts card.
    for (const [abbr, card] of [['dB', 'tour.res'], ['LFO', 'tour.sweep'], ['RES', 'tour.readouts'], ['Hz', 'tour.center']]) {
      assert.equal(inOrder().find((t) => TOKEN[abbr].test(t.text))?.id, card, abbr);
    }
    for (const t of anyTime()) for (const abbr of Object.keys(map)) if (TOKEN[abbr].test(t.text)) assert.ok(explained(t.text, abbr), `${t.id}: ${abbr} not written out`);
  });
  it('RATCHET: every ALL-CAPS short word (2–5 letters) is a plain word or an on-screen label, or it is in the map', () => {
    const KNOWN = new Set(['IN', 'OUT', 'SWEEP', 'RATE', 'DEPTH', 'PINK', 'NOISE', 'WHITE', 'LAB', 'NOTES', 'GUIDE', 'ME', 'STEP', 'BY']);
    const unknown = new Set<string>();
    for (const t of [...inOrder(), ...anyTime()]) for (const m of t.text.matchAll(/\b[A-Z]{2,5}\b/g)) if (!KNOWN.has(m[0]) && !(m[0] in map)) unknown.add(m[0]);
    assert.deepEqual([...unknown], []);
  });
  it('RATCHET: every step says what the student did: ≤ 60 characters, "You …", the exact labels', () => {
    for (const s of walk.steps) {
      assert.ok(s.doneLine && s.doneLine.length <= SG.DONE_LINE_MAX, `${s.id}: ${s.doneLine?.length}`);
      assert.match(s.doneLine!, /^You /, s.id);
    }
    assert.equal(step('phaser.center').doneLine, 'You moved CENTER from 400 Hz to 2000 Hz.');
  });
  it('RATCHET (rule 34, owner 2026-11-30): age-13 words, no figurative verbs, no colon or semicolon chains in the walk’s own lines', () => {
    const FIGURATIVE = /\b(lifts?|packs?|tames?|colou?rs?|smears?|swallows?|carves?|rides?|crowds?)\b/i;
    for (const t of [...inOrder(), ...anyTime()]) assert.doesNotMatch(t.text, FIGURATIVE, `${t.id}: ${t.text}`);
    // "The display:" is a label; any other colon or semicolon joins two clauses.
    const own = [walk.walkIntro!.learn, walk.walkIntro!.next, ...walk.tour.map((c) => c.line.replace(/^The display: /, '')), walk.freePlay, ...walk.steps.flatMap((s) => [s.doneLine ?? '', ...(s.keep ?? []).map((k) => k.hint), ...(s.requires ?? []).map((r) => r.restore)])];
    for (const t of own) assert.doesNotMatch(t, /[:;]/, t);
  });
});
