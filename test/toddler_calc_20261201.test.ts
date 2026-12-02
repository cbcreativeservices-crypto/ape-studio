/**
 * Toddler bug-test pass 1, area calc (2026-12-01 night). D53: an input with no
 * answer is refused in words, never a result card with a "—" or a 0 beside it.
 *
 * 1. Loudspeaker SPL & Amplifier Power — LISTENING DISTANCE 0 m: the reverse
 *    solve printed REQUIRED POWER "0 W" and dB ABOVE THE 1 W REFERENCE "—"
 *    (20·log10(0) = −∞). The field is now `positive`. NUMBER OF SPEAKERS 0 was
 *    silently counted as 1 (Math.max(1, N)) — now `positive` too.
 * 2. Constant-Voltage Systems — LINE VOLTAGE 0 V: LINE CURRENT printed "— A"
 *    beside a confident load and amp fit (I = P ÷ 0). The field is now `positive`.
 * 3. Sabine — RT60 from a surface list whose areas or α are all 0: TOTAL
 *    ABSORPTION "0 m²" beside an RT60 of "— s" (0.161·V ÷ 0). Refused in words.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks, stripTypeScriptTypes } from 'node:module';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = process.cwd();
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('.') && !/\.[cm]?[jt]sx?$/.test(specifier)) {
      const candidate = new URL(specifier + '.ts', context.parentURL);
      if (existsSync(fileURLToPath(candidate))) return { url: candidate.href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

type AnyObj = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const { getWorkspace } = await import('../src/screens/lab/calc/registry.ts');
const url = (p: string) => pathToFileURL(join(ROOT, 'src/screens/lab/calc', p)).href;
const slice = (src: string, from: string, to: string) => {
  const a = src.indexOf(from);
  const b = src.indexOf(to, a);
  assert.ok(a > 0 && b > a, `slice ${from}`);
  return src.slice(a, b);
};
// The REAL calcPanel compute block (calcPanel.tsx imports react-native).
const M: AnyObj = await import(
  'data:text/javascript;base64,' +
    Buffer.from(
      stripTypeScriptTypes(
        `import { isRefused } from '${url('calcTypes.ts')}';\n` +
          `import { domainError, fmt, fmtSamples, namedOutputUnit, negativeInput, outputUnits, parseList, parseQuantity, unitsFor, wholeCount } from '${url('calcUnits.ts')}';\n` +
          slice(read('src/screens/lab/calc/calcPanel.tsx'), 'export function defaultUnitIdx(', 'export const FieldRow'),
      ),
    ).toString('base64')
);

const run = (ws: string, key: string, v: Record<string, number | number[]>) => {
  const w = getWorkspace(ws);
  const f = w.functions.find((x: AnyObj) => x.key === key);
  assert.ok(f, `${ws}.${key}`);
  return M.runCompute(f, v, f.inputs.map((k: string) => w.fields.find((x: AnyObj) => x.key === k)));
};
const allFinite = (r: AnyObj) => r.outputs.every((o: AnyObj) => !('value' in o) || Number.isFinite(o.value));

describe('toddler calc 1 — Loudspeaker SPL: a 0 m listening distance is refused in words', () => {
  const base = { sens: 97, target: 105, power: 500, dist: 0, headroom: 6, nspk: 1 };
  for (const key of ['reqpower', 'predictspl', 'maxspl']) {
    it(`${key} at 0 m says LISTENING DISTANCE must be above 0`, () => {
      const r = run('speakerpower', key, base);
      assert.equal(r.computeError, true);
      assert.equal(r.inputError, 'LISTENING DISTANCE must be above 0.');
      assert.equal(r.outputs.length, 0);
    });
  }
  for (const key of ['reqpower', 'predictspl']) {
    it(`${key} with 0 speakers says NUMBER OF SPEAKERS must be above 0 (it was counted as 1)`, () => {
      const r = run('speakerpower', key, { ...base, dist: 10, nspk: 0 });
      assert.equal(r.computeError, true);
      assert.equal(r.inputError, 'NUMBER OF SPEAKERS must be above 0.');
    });
  }
  it('10 m still answers: 105 + 20 + 6 − 97 = 34 dB over 1 W → 2512 W', () => {
    const r = run('speakerpower', 'reqpower', { ...base, dist: 10 });
    assert.equal(r.computeError, false);
    assert.ok(allFinite(r));
    const p = r.outputs.find((o: AnyObj) => o.label === 'REQUIRED POWER (one speaker)');
    assert.ok(Math.abs(p.value - Math.pow(10, 3.4)) < 1e-6);
  });
});

describe('toddler calc 2 — Constant-Voltage: a 0 V line is refused in words', () => {
  it('load at 0 V says LINE VOLTAGE must be above 0', () => {
    const r = run('cv70', 'load', { taps: [10, 10], prated: 250, vline: 0, hr: 1 });
    assert.equal(r.computeError, true);
    assert.equal(r.inputError, 'LINE VOLTAGE must be above 0.');
  });
  it('70.7 V still answers: 120 W ÷ 70.7 V = 1.697 A', () => {
    const r = run('cv70', 'load', { taps: Array(12).fill(10), prated: 250, vline: 70.7, hr: 1 });
    assert.ok(allFinite(r));
    const i = r.outputs.find((o: AnyObj) => o.label === 'LINE CURRENT');
    assert.ok(Math.abs(i.value - 120 / 70.7) < 1e-9);
  });
});

describe('toddler calc 3 — Sabine surface list with no absorption is refused in words', () => {
  for (const [name, v] of [
    ['every area 0', { vol: 100, surfaces: [0, 0], coeffs: [0.3, 0.2] }],
    ['every α 0', { vol: 100, surfaces: [20, 12], coeffs: [0, 0] }],
  ] as const) {
    it(name, () => {
      const r = run('sabine', 'rtFromSurfaces', v as AnyObj);
      assert.equal(r.computeError, true);
      assert.match(r.inputError, /absorb nothing/);
      assert.equal(r.outputs.length, 0);
    });
  }
  it('a real list still answers: A = 20·0.05 + 20·0.3 + 12.5·0.9 = 18.25 m²', () => {
    const r = run('sabine', 'rtFromSurfaces', { vol: 100, surfaces: [20, 20, 12.5], coeffs: [0.05, 0.3, 0.9] });
    assert.equal(r.computeError, false);
    assert.ok(allFinite(r));
    const a = r.outputs.find((o: AnyObj) => o.label === 'TOTAL ABSORPTION A');
    assert.ok(Math.abs(a.value - 18.25) < 1e-9);
  });
});

describe('toddler calc 5 — Mic Output & Preamp Gain: the mic level at 1 Pa is shown in dBu, not a bare dB', () => {
  it('2 mV/Pa → −51.76 dBu (20·log10(0.002 / 0.7746)); the row states dBu', () => {
    const r = run('micgain', 'maxspl', { sens: 2, maxIn: 20 });
    const o = r.outputs.find((x: AnyObj) => /MIC LEVEL/.test(x.label));
    assert.ok(o && 'value' in o);
    assert.ok(Math.abs(o.value - 20 * Math.log10(0.002 / Math.sqrt(0.6))) < 1e-9);
    assert.equal(M.formatOutput(o, 4, 0), '-51.76 dBu');
  });
});
