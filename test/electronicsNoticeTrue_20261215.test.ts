/**
 * Electronics Workbench lab: a step never counts while its NOTICE quotes a number the display does not show
 * (lead, 2026-12-15, guide pass WK6-A on the committed guide engine; ruling R37).
 *
 * The guide engine counts a step as soon as its done rule holds, and "Show me" counts a step whose setting is already
 * right. So a step's done rule (its DO plus its kept and required settings) must hold ONLY where the NOTICE is true.
 * WK6-A found two that did not (Lesson 3 LOAD 100 Ω with POWER ON; Lesson 8 DIRTY WIPER with WIPER off 50 %).
 *
 * For every bench lesson: walk the guide from START as a learner would (way 1 of the bench tests). At each step's done
 * setting, put every OTHER dock control to each of its other values (a slider to its ends and middle), the way a
 * learner arriving by ‹ BACK, "Start at", or free play could have left it. Wherever the step's done rule still holds,
 * every number its NOTICE quotes must be on the display (readouts, drawing labels, the dock's own words).
 */
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('.') && !/\.[cm]?[jt]sx?$/.test(specifier) && context.parentURL) {
      const candidate = new URL(specifier + '.ts', context.parentURL);
      if (existsSync(fileURLToPath(candidate))) return { url: candidate.href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

type AnyRec = Record<string, any>;
type V = Record<string, string | number>;

const EW = '../src/screens/lab/electronics/';
const BT = await import(`${EW}bench/benchTypes.ts`);
const { buildEwWalk } = await import(`${EW}pages/ewWalk.ts`);
const { finishGuide } = await import('../src/screens/lab/kit/guideFinish.ts');
const { leafHolds, ruleLeaves } = await import('../src/features/lab/walkthrough/evaluate.ts');
const { stepRule } = await import('../src/features/lab/walkthrough/flow.ts');

const BENCH = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 19];
type Lesson = { n: number; L: AnyRec; G: AnyRec; start: V; controls: AnyRec[]; model: (v: V) => AnyRec; settle?: (v: V, c: string) => V };
const LESSONS: Lesson[] = [];
for (const n of BENCH) {
  const nn = String(n).padStart(2, '0');
  const M = await import(`${EW}benches/lesson${nn}Model.ts`);
  const L = (await import(`${EW}data/lesson${nn}.ts`))[`LESSON_${nn}`];
  const G = (await import(`${EW}pages/guides/guide${nn}.ts`))[`GUIDE_${nn}`];
  LESSONS.push({ n, L, G, start: M[`START_${nn}`], controls: [...M[`CONTROLS_${nn}`]], model: M[`model${nn}`], settle: M[`settle${nn}`] });
}

/** NOTICE numbers that belong to another setting the line names (rule 73 comparisons), as in the bench tests. */
const ELSEWHERE: Record<string, string[]> = {
  'ew.08.load_100k': ['500 mV'],
  'ew.08.taper_log': ['500 mV'],
  'ew.10.freq_100': ['62.83 Ω', '1 kHz', '15.92 mA'],
  'ew.04.add_load': ['0 V'], // "0 V REF", the net's name
  'ew.11.freq_20k': ['6 dB'], // "each doubling drops the level by about 6 dB", a rule of thumb
  'ew.12.line_50': ['60 Hz'], // "as at LINE 60 Hz"
  'ew.15.phase_180': ['−200 mV'], // "where it read −200 mV peak with PHASE at 0°"
  'ew.16.line_60': ['95.31 mV', '50 Hz'], // "against 95.31 mV with LINE at 50 Hz"
  'ew.15.power_on': ['50 mV'], // "against 50 mV with BUFFER OUT"
  'ew.16.load_100': ['40 mW', '10 mA'], // "ten times the 40 mW at LOAD 10 mA"
  'ew.16.weak_cap': ['79.76 mV'], // "against 79.76 mV with FAULT at NONE"
};
const DO_SETS: Record<string, [string, string | number]> = { 'ew.09.part_reversed': ['part', 'v16_reversed'] };

const NUM = /(?<![\d.])[−-]?\d+(?:\.\d+)?\s(?:µV|mV|V|µA|mA|A|MΩ|kΩ|Ω|µW|mW|W|kHz|Hz|µs|ms|s|µF|mH|dB|%)(?![A-Za-zΩµ\d])/gu;
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function shown(l: Lesson, v: V, o: AnyRec): string[] {
  const out: string[] = [];
  for (const b of o.bezel ?? []) {
    out.push(String(b.v));
    if (b.sub !== undefined) out.push(String(b.sub));
  }
  const walk = (x: unknown) => {
    if (typeof x === 'string') out.push(x);
    else if (Array.isArray(x)) x.forEach(walk);
    else if (x && typeof x === 'object') Object.values(x).forEach(walk);
  };
  walk(o.scene);
  for (const c of l.controls) {
    if (c.kind === 'slider') out.push(c.format(Number(v[c.id])));
    else out.push(String(c.options.find((x: AnyRec) => x.id === v[c.id])?.label ?? ''));
  }
  return out;
}
function missingQuotes(l: Lesson, v: V, text: string, elsewhere: readonly string[]): string[] {
  const all = shown(l, v, l.model(v));
  const miss: string[] = [];
  for (const m of text.matchAll(NUM)) {
    if (elsewhere.includes(m[0])) continue;
    const re = new RegExp(`(?<![\\d.])${esc(m[0])}(?![\\d])`, 'u');
    if (!all.some((s) => re.test(s))) miss.push(m[0]);
  }
  return miss;
}
function lockReason(c: AnyRec, v: V): string | null {
  if (c.circuit && BT.isPowered(v)) return BT.POWER_LOCK_REASON;
  return c.lockedWhen?.(v) ?? null;
}
function setVia(l: Lesson, v: V, id: string, x: string | number): V | null {
  const c = l.controls.find((k) => k.id === id)!;
  let cur = v;
  if (lockReason(c, cur) && BT.isPowered(cur) && !lockReason(c, { ...cur, power: 'off' })) {
    const p = l.controls.find((k) => k.id === 'power')!;
    if (lockReason(p, cur)) return null;
    cur = l.settle ? l.settle({ ...cur, power: 'off' }, 'power') : { ...cur, power: 'off' };
  }
  if (lockReason(c, cur)) return null;
  const next = { ...cur, [id]: x };
  return l.settle ? l.settle(next, id) : next;
}
const walkState = (l: Lesson, v: V): AnyRec => {
  const o = l.model(v);
  return { ...v, state: o.states?.[0], refused: !!o.refused };
};
function doOf(l: Lesson, s: AnyRec): [string, string | number] | null {
  if (DO_SETS[s.id]) return DO_SETS[s.id]!;
  const t = l.L.walkthrough.find((w: AnyRec) => `ew.${String(l.n).padStart(2, '0')}.${w.id}` === s.id)?.target;
  const c = t && l.controls.find((k) => k.id === t.control);
  if (!c) return null;
  return [t.control, c.kind === 'slider' ? Number(t.value) : t.value];
}
function others(c: AnyRec, cur: string | number): (string | number)[] {
  if (c.kind === 'slider') return [...new Set([c.min, c.max, Math.round((c.min + c.max) / 2 / (c.step ?? 1)) * (c.step ?? 1)])].filter((x) => x !== Number(cur));
  return c.options.map((o: AnyRec) => o.id).filter((id: string) => id !== cur);
}

describe('a step never counts while its NOTICE quotes a number the display does not show', () => {
  for (const l of LESSONS) {
    it(`Lesson ${l.n}`, () => {
      const walk = finishGuide(buildEwWalk(l.L, l.G.map), l.G.finish);
      let v: V = { ...l.start };
      const bad: string[] = [];
      let tried = 0;
      for (const s of walk.steps) {
        const rule = stepRule(s);
        if (!rule) continue;
        const leaves = ruleLeaves(rule);
        for (const leaf of leaves) if ('param' in leaf && 'eq' in leaf && !leafHolds(leaf, walkState(l, v)) && l.controls.some((c) => c.id === leaf.param)) v = setVia(l, v, leaf.param, leaf.eq as string | number) ?? v;
        const d = doOf(l, s);
        if (d) v = setVia(l, v, d[0], d[1]) ?? v;
        for (const leaf of leaves) if ('param' in leaf && 'eq' in leaf && !leafHolds(leaf, walkState(l, v)) && l.controls.some((c) => c.id === leaf.param)) v = setVia(l, v, leaf.param, leaf.eq as string | number) ?? v;
        if (!leaves.every((x) => leafHolds(x, walkState(l, v)))) continue; // way 1 of the bench tests covers reaching it
        const elsewhere = ELSEWHERE[s.id] ?? [];
        assert.deepEqual(missingQuotes(l, v, s.notice ?? '', elsewhere), [], `${s.id}: NOTICE true on the walk`);
        const ruled = new Set(leaves.filter((x) => 'param' in x).map((x) => (x as AnyRec).param));
        for (const c of l.controls) {
          if (ruled.has(c.id)) continue;
          for (const alt of others(c, v[c.id]!)) {
            const w = setVia(l, v, c.id, alt);
            if (!w || !leaves.every((x) => leafHolds(x, walkState(l, w)))) continue;
            tried++;
            const miss = missingQuotes(l, w, s.notice ?? '', elsewhere);
            if (miss.length) bad.push(`${s.id} with ${c.id}=${alt}: NOTICE quotes ${miss.join(', ')}`);
          }
        }
      }
      assert.ok(tried > 0, 'some other settings were tried');
      assert.deepEqual(bad, []);
    });
  }
});
