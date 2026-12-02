/**
 * Pro Audio Safety Lab — the Lesson 2 and Lesson 7 engines (owner build go
 * 2026-12-01). Every verification number of the spec, the refusals, order
 * independence, the source-of-truth check against the app's NIOSH function,
 * and every state id the mappings return exists in the lesson data.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import ts from 'typescript';
import {
  allowedHours, dailyDose, energyAverageDba, fmtPct, fmtTime, lesson02StateId, runningPct, LESSON02_STATE_IDS,
  MODEL_MAX_DBA, MODEL_MIN_DBA, type ExposureSegment,
} from '../src/screens/lab/safety/engine/exposure.ts';
import {
  staticStability, lesson07StateId, LESSON07_STATE_IDS, L07, CONDITIONS, SCENES, RESPONSES, CONDITION_LABEL, PLACEMENT_LABEL,
} from '../src/screens/lab/safety/engine/stability.ts';
import { SAFETY_LESSON_02 } from '../src/screens/lab/safety/data/lesson02.ts';
import { SAFETY_LESSON_07 } from '../src/screens/lab/safety/data/lesson07.ts';

const ROOT = process.cwd();
const seg = (dBA: number, hours: number, label = 'segment', measured = true): ExposureSegment => ({ label, dBA, hours, measured });
const total = (segs: ExposureSegment[]) => {
  const r = dailyDose(segs);
  assert.ok(r.ok, r.ok ? '' : r.message);
  return r.totalPct;
};
const close = (a: number, b: number, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps, `${a} ≠ ${b}`);

describe('exposure: T(L) and the source of truth', () => {
  it('T(L) = 8 × 2^((85 − L)/3) h: the reference table', () => {
    for (const [L, h] of [[85, 8], [88, 4], [91, 2], [94, 1], [97, 0.5], [100, 0.25], [103, 0.125], [106, 0.0625]] as const) close(allowedHours(L), h);
    assert.ok(Number.isNaN(allowedHours(NaN)));
  });
  it('equals the app’s allowableSec(db, "niosh3") for 80–110 dBA (its source, transpiled: the module itself needs React Native)', () => {
    const src = readFileSync(join(ROOT, 'src/features/audio/exposureMonitor.ts'), 'utf8').replace(/\r\n/g, '\n');
    const m = /export function allowableSec\([\s\S]*?\n\}\n/.exec(src);
    assert.ok(m, 'allowableSec is no longer in exposureMonitor.ts — re-point this check');
    const js = ts.transpileModule(m[0].replace(/^export /, ''), { compilerOptions: { target: ts.ScriptTarget.ES2020 } }).outputText;
    const allowableSec = new Function(`${js}; return allowableSec;`)() as (db: number, s: string) => number;
    for (let L = MODEL_MIN_DBA; L <= MODEL_MAX_DBA; L += 0.5) {
      const app = allowableSec(L, 'niosh3') / 3600;
      assert.ok(Math.abs(app - allowedHours(L)) <= 1e-12 * Math.max(1, app), `${L} dBA: ${app} h vs ${allowedHours(L)} h`);
    }
  });
});

describe('exposure: the spec’s verification numbers', () => {
  it('85 dBA / 8 h = 100%', () => close(total([seg(85, 8)]), 100));
  it('88 dBA / 2 h = 50%', () => close(total([seg(88, 2)]), 50));
  it('94 dBA / 30 min = 50%', () => close(total([seg(94, 0.5)]), 50));
  it('those two together = 100%', () => close(total([seg(88, 2), seg(94, 0.5)]), 100));
  it('100 dBA / 15 min = 100%', () => close(total([seg(100, 0.25)]), 100));
  it('94 dBA / 2 h = 200%', () => close(total([seg(94, 2)]), 200));
  it('zero time = 0%', () => {
    assert.equal(total([seg(100, 0)]), 0);
    assert.equal(total([]), 0);
  });
  it('90 dBA / 1 h ≈ 39.685%', () => {
    const p = total([seg(90, 1)]);
    close(p, 100 / (8 * Math.pow(2, -5 / 3)));
    assert.ok(Math.abs(p - 39.685) < 0.001, String(p));
    assert.equal(fmtPct(p), '39.7%');
    assert.equal(fmtTime(allowedHours(90)), '2 h 31 min');
  });
  it('order independence: every permutation gives the same total, to the bit', () => {
    const day = [seg(85, 2), seg(91, 1), seg(97, 0.25), seg(90, 1 / 3), seg(103, 0.1)];
    const want = total(day);
    const perms = (a: ExposureSegment[]): ExposureSegment[][] => (a.length <= 1 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((p) => [x, ...p])));
    for (const p of perms(day)) assert.equal(total(p), want);
  });
  it('example day 85/2 h + 91/1 h + 97/15 min = 25 + 50 + 50 = 125%', () => {
    const r = dailyDose([seg(85, 2), seg(91, 1), seg(97, 0.25)]);
    assert.ok(r.ok);
    r.segments.forEach((s, i) => close(s.pct, [25, 50, 50][i]));
    close(r.totalPct, 125);
    assert.deepEqual(runningPct(r).map((v) => Math.round(v * 1e9) / 1e9), [25, 75, 125]);
  });
  it('last reduced to 94/15 min = 100%; alternative 91/15 min = 87.5%', () => {
    close(total([seg(85, 2), seg(91, 1), seg(94, 0.25)]), 100);
    const p = total([seg(85, 2), seg(91, 1), seg(91, 0.25)]);
    close(p, 87.5);
    assert.equal(fmtPct(p), '87.5%');
  });
  it('a break never resets dose: a quiet segment adds nothing and erases nothing', () => {
    const before = total([seg(85, 2), seg(91, 1)]);
    const r = dailyDose([seg(85, 2), seg(91, 1), seg(70, 0.5, 'QUIET BREAK'), seg(91, 0.25)]);
    assert.ok(r.ok);
    close(r.totalPct, before + 12.5);
    assert.equal(r.segments[2].status, 'below_model');
    assert.equal(r.anyBelowModel, true);
  });
});

describe('exposure: refusals and the model’s range', () => {
  const refused = (segs: ExposureSegment[], reason: string) => {
    const r = dailyDose(segs);
    assert.ok(!r.ok, 'should be refused');
    assert.equal(r.reason, reason);
    assert.ok(r.message.length > 10);
  };
  it('negative, non-finite and blank values are refused', () => {
    refused([seg(85, -1)], 'negative');
    refused([seg(-5, 1)], 'negative');
    refused([seg(85, NaN)], 'not_finite');
    refused([seg(Infinity, 1)], 'not_finite');
    refused([seg(85, Infinity)], 'not_finite');
    refused([{ label: 'x', dBA: undefined as unknown as number, hours: 1 }], 'not_finite');
  });
  it('above 110 dBA is refused (no extrapolation); 110 itself is in the model', () => {
    refused([seg(110.5, 0.01)], 'above_model');
    refused([seg(85, 1), seg(120, 0.01)], 'above_model');
    const r = dailyDose([seg(110, 0.01)]);
    assert.ok(r.ok && r.segments[0].status === 'counted');
  });
  it('more than 24 hours in a day is refused', () => {
    refused([seg(85, 25)], 'too_long');
    refused([seg(85, 12), seg(88, 12), seg(70, 1)], 'too_long');
  });
  it('below 80 dBA is OUTSIDE THE MODEL: it contributes 0 but is flagged, never shown as zero risk', () => {
    const r = dailyDose([seg(79.9, 8)]);
    assert.ok(r.ok);
    assert.equal(r.totalPct, 0);
    assert.equal(r.segments[0].status, 'below_model');
    assert.equal(r.segments[0].allowedHours, null);
    assert.equal(r.anyBelowModel, true);
    assert.equal(dailyDose([seg(80, 8)]).ok && (dailyDose([seg(80, 8)]) as { segments: { status: string }[] }).segments[0].status, 'counted');
  });
  it('an unmeasured segment makes the total PARTIAL and adds no number', () => {
    const r = dailyDose([seg(85, 2), seg(NaN, 1, 'show', false)]);
    assert.ok(r.ok);
    assert.equal(r.partial, true);
    close(r.totalPct, 25);
    assert.equal(r.segments[1].status, 'unmeasured');
  });
});

describe('exposure: the energy average is separate from the dose', () => {
  it('80 and 100 dBA for equal time average to about 97 dBA, not 90', () => {
    const e = energyAverageDba([{ dBA: 80, hours: 1 }, { dBA: 100, hours: 1 }]);
    assert.ok(e != null && Math.abs(e - 97.0) < 0.05, String(e));
    assert.equal(energyAverageDba([]), null);
    assert.equal(energyAverageDba([{ dBA: 85, hours: 0 }]), null);
    close(energyAverageDba([{ dBA: 91, hours: 3 }]) as number, 91);
  });
});

describe('exposure: display formatting rounds only for display', () => {
  it('percent and time words', () => {
    assert.equal(fmtPct(100), '100%');
    assert.equal(fmtPct(12.5), '12.5%');
    assert.equal(fmtPct(0), '0%');
    assert.equal(fmtPct(0.01), '< 0.1%');
    assert.equal(fmtPct(48387.1), '48,387%');
    assert.equal(fmtTime(0.25), '15 min');
    assert.equal(fmtTime(2), '2 h');
    assert.equal(fmtTime(2.5), '2 h 30 min');
    assert.equal(fmtTime(allowedHours(106)), '3.75 min');
    assert.equal(fmtTime(0), '0 min');
  });
});

describe('exposure: the lesson’s states', () => {
  const ids = new Set(SAFETY_LESSON_02.interaction.kind === 'simulator' ? SAFETY_LESSON_02.interaction.states.map((s) => s.id) : []);
  it('every id the mapping can return exists in data/lesson02.ts', () => {
    for (const id of LESSON02_STATE_IDS) assert.ok(ids.has(id), id);
  });
  it('each verification day maps to its state, in any order', () => {
    const cases: [ExposureSegment[], string][] = [
      [[seg(85, 8)], 'ref_85_8h'],
      [[seg(88, 2)], 'seg_88_2h'],
      [[seg(94, 0.5)], 'seg_94_30m'],
      [[seg(94, 0.5), seg(88, 2)], 'pair_100'],
      [[seg(100, 0.25)], 'seg_100_15m'],
      [[seg(94, 2)], 'seg_94_2h'],
      [[seg(90, 1)], 'seg_90_1h'],
      [[seg(97, 0)], 'zero_time'],
      [[seg(97, 0.25), seg(85, 2), seg(91, 1)], 'example_day'],
      [[seg(85, 2), seg(91, 1), seg(94, 0.25)], 'example_reduced'],
      [[seg(85, 2), seg(91, 1), seg(91, 0.25)], 'example_lower'],
      [[seg(85, 2), seg(70, 0.5), seg(91, 1)], 'quiet_break'],
      [[seg(85, 2), seg(91, 1, 'x', false)], 'partial'],
    ];
    for (const [d, id] of cases) assert.equal(lesson02StateId(d), id, id);
    assert.equal(lesson02StateId([seg(85, 2)]), null);
    assert.equal(lesson02StateId([seg(120, 2)]), null);
  });
});

describe('stability: the static model', () => {
  it('the lesson’s numbers: b = 0.4 m; x = 0.1 inside, 0.4 threshold, 0.5 outside', () => {
    const p = (x: number) => {
      const r = staticStability(L07.b, x);
      assert.ok(r.ok);
      return r.placement;
    };
    assert.equal(p(L07.inside), 'inside');
    assert.equal(p(L07.threshold), 'threshold');
    assert.equal(p(L07.outside), 'outside');
    assert.equal(p(-0.5), 'outside', 'either side');
    const o = staticStability(0.4, 0.5);
    assert.ok(o.ok);
    close(o.margin, -0.1, 1e-12);
    // float steps land exactly on the edge
    assert.equal((staticStability(0.1 + 0.2, 0.3) as { placement: string }).placement, 'threshold');
  });
  it('every condition forces HOLD, even inside; none does not', () => {
    for (const c of CONDITIONS) {
      const r = staticStability(0.4, 0.1, c);
      assert.ok(r.ok);
      assert.equal(r.placement, 'inside');
      assert.equal(r.hold, c !== 'none', c);
    }
  });
  it('refuses a missing base or non-numbers', () => {
    assert.equal(staticStability(0, 0.1).ok, false);
    assert.equal(staticStability(-0.2, 0.1).ok, false);
    assert.equal(staticStability(NaN, 0.1).ok, false);
    assert.equal(staticStability(0.4, Infinity).ok, false);
  });
  it('never a "safe" or "stable" verdict word', () => {
    const words = [...Object.values(PLACEMENT_LABEL), ...Object.values(CONDITION_LABEL), ...SCENES.map((s) => s.label), ...RESPONSES.map((r) => r.label)].join(' ');
    assert.doesNotMatch(words, /\b(safe|stable)\b/i);
  });
});

describe('stability: the lesson’s states', () => {
  const ids = new Set(SAFETY_LESSON_07.interaction.kind === 'simulator' ? SAFETY_LESSON_07.interaction.states.map((s) => s.id) : []);
  it('every id the mapping can return exists in data/lesson07.ts', () => {
    for (const id of LESSON07_STATE_IDS) assert.ok(ids.has(id), id);
  });
  it('maps placements, conditions (which override), scenes and responses', () => {
    const base = { b: 0.4, x: 0.1, condition: 'none' as const, scene: null, response: null };
    assert.equal(lesson07StateId(base), 'inside');
    assert.equal(lesson07StateId({ ...base, x: 0.4 }), 'threshold');
    assert.equal(lesson07StateId({ ...base, x: 0.5 }), 'outside');
    assert.equal(lesson07StateId({ ...base, x: 0.25 }), null);
    assert.equal(lesson07StateId({ ...base, b: 0.5 }), null);
    assert.equal(lesson07StateId({ ...base, condition: 'unknown_rating' }), 'cond_unknown_rating');
    assert.equal(lesson07StateId({ ...base, condition: 'poor_footing' }), 'cond_footing');
    assert.equal(lesson07StateId({ ...base, condition: 'wind' }), 'cond_wind');
    assert.equal(lesson07StateId({ ...base, condition: 'impact' }), 'cond_height');
    assert.equal(lesson07StateId({ ...base, condition: 'height_change' }), 'cond_height');
    for (const s of SCENES) assert.equal(lesson07StateId({ ...base, scene: s.id }), s.stateId);
    assert.equal(lesson07StateId({ ...base, scene: 'public', response: 'restrict' }), 'response_restrict');
    assert.equal(lesson07StateId({ ...base, scene: 'public', response: 'adjust' }), 'response_unsafe');
    assert.equal(lesson07StateId({ ...base, scene: 'stacked', response: 'keep' }), 'response_unsafe');
    assert.equal(lesson07StateId({ ...base, scene: 'approved', response: 'keep' }), 'scene_approved', 'no hazard cue: no response state');
  });
  it('the scene and response keys are the data’s words', () => {
    const ctl = SAFETY_LESSON_07.interaction.kind === 'simulator' ? SAFETY_LESSON_07.interaction.controls : [];
    const note = (id: string) => ctl.find((c) => c.id === id)?.note ?? '';
    for (const s of SCENES) assert.ok(note('scene').includes(s.label), s.label);
    for (const r of RESPONSES) assert.ok(note('response').includes(r.label), r.label);
    for (const c of CONDITIONS) assert.ok(note('condition').includes(CONDITION_LABEL[c]), c);
  });
});
