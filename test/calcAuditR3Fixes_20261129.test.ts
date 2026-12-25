/**
 * Receipt: Comp A calculator audit round 3 (owner GO 2026-11-29). Two majors:
 * K13 — timecode at the shorthand rates 23.98 / 47.95 computes with the exact
 * 24000/1001 / 48000/1001 rate the rate check accepts; K14 — a report's
 * PRIMARY RESULT is the answer the function's name promises
 * (`primaryResultLabel`), a text answer too when the label names it. Plus a
 * spot check of the 250 language fixes (247 applied, 3 skipped).
 *
 * Expected figures are worked by hand: 86 400 ÷ (24000/1001) = 3603.6 s;
 * 172 800 ÷ (48000/1001) = 3603.6 s; treatment.panels ΔA = 0.161·150·(1/0.5 −
 * 1/1.2) = 28.175 m², ÷ (2.88 × 0.9) = 10.87 → 11 panels.
 */
// wording updated 2026-12-25, owner "Approve all"
// wording updated 2026-12-24, text audit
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
const { WORKFLOW_TEMPLATES } = await import('../src/screens/lab/calc/workflowCatalog.ts');
const U = await import('../src/screens/lab/calc/calcUnits.ts');
const R = await import('../src/screens/lab/calc/calcReport.ts');
const { SYMBOL_GROUPS } = (await import('../src/screens/lab/calc/symbolsKey.ts')) as AnyObj;

const url = (p: string) => pathToFileURL(join(ROOT, 'src/screens/lab/calc', p)).href;
const slice = (src: string, from: string, to: string) => {
  const a = src.indexOf(from);
  const b = src.indexOf(to, a);
  assert.ok(a > 0 && b > a, `slice ${from}`);
  return src.slice(a, b);
};
const PANEL_SRC = read('src/screens/lab/calc/calcPanel.tsx');
const RUN_SRC = read('src/screens/lab/calc/CalcWorkflowRunScreen.tsx');
// The REAL calcPanel compute block + the runner's REAL chain and summary.
const M: AnyObj = await import(
  'data:text/javascript;base64,' +
    Buffer.from(
      stripTypeScriptTypes(
        `import { isRefused, refusalRows } from '${url('calcTypes.ts')}';\n` +
          `import { NEGATIVE_MSG, domainError, domainMsg, fmt, fmtCarried, isNonNegativeField, listProblem, liveImport, negativeInput, fmtSamples, namedOutputUnit, outputUnits, parseList, parseQuantity, unitsFor, wholeCount } from '${url('calcUnits.ts')}';\n` +
          `import { resolveStep } from '${url('workflowCatalog.ts')}';\n` +
          `import { carriedInputs, carriedValue, carrySource } from '${url('workflowCarry.ts')}';\n` +
          `import { ESTIMATE_SOURCE_LABEL, estimateFor, estimateLabel, estimateReportLine, estimateValue } from '${url('workflowEstimate.ts')}';\n` +
          slice(PANEL_SRC, 'export function defaultUnitIdx(', 'export const FieldRow') +
          slice(RUN_SRC, 'function linkedBound(', '/** Human line for a source label') +
          slice(RUN_SRC, 'function sourceLabel(', '/**\n * The compute chain') +
          slice(RUN_SRC, 'function computeChain(', 'export function CalcWorkflowRunScreen()') +
          '\nexport { computeChain, buildRunSummary };\n',
      ),
    ).toString('base64')
);

const fnOf = (ws: string, key: string): AnyObj => {
  const f = getWorkspace(ws).functions.find((x: AnyObj) => x.key === key);
  assert.ok(f, `${ws}.${key}`);
  return f;
};
/** calcPanel.runCompute on BASE-unit values, as the screen runs it. */
const run = (ws: string, key: string, v: Record<string, number>) => {
  const w = getWorkspace(ws);
  const f = fnOf(ws, key);
  return M.runCompute(f, v, f.inputs.map((k: string) => w.fields.find((x: AnyObj) => x.key === k)));
};
const row = (r: AnyObj, label: string) => {
  const o = r.outputs.find((x: AnyObj) => x.label === label);
  assert.ok(o, `${label} in ${r.outputs.map((x: AnyObj) => x.label).join(', ')} ${r.inputError ?? ''}`);
  return o;
};
const shown = (r: AnyObj, label: string) => M.formatOutput(row(r, label), 4, 0);
const near = (a: number, b: number, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} ≠ ${b}`);
const tpl = (id: string): AnyObj => {
  const t = (WORKFLOW_TEMPLATES as AnyObj[]).find((x) => x.id === id);
  assert.ok(t, id);
  return t;
};
const manual = (raw: string) => ({ raw, source: { kind: 'manual' } });

/** A finished run of template `w` on what the learner typed; the summary is
 *  the runner's own buildRunSummary over its own computeChain. */
function finishedRun(w: AnyObj, set: Record<number, Record<string, { raw: string; source: AnyObj }>>) {
  const r = {
    id: 'run-k',
    workflowId: w.id,
    workflowName: w.name,
    startedAt: '2026-11-27T20:00:00.000Z',
    completedAt: '2026-11-27T21:00:00.000Z',
    stepIndex: w.steps.length,
    steps: w.steps.map((s: AnyObj, i: number) => {
      const ws = getWorkspace(s.workspaceId);
      const inputs: AnyObj = {};
      for (const [k, b] of Object.entries(set[i] ?? {})) {
        inputs[k] = { ...b, unitIdx: M.defaultUnitIdx(ws.fields.find((x: AnyObj) => x.key === k)) };
      }
      return { inputs, stale: false };
    }),
  };
  const computed = M.computeChain(w, r);
  const summary = M.buildRunSummary(w, r, computed, (i: number) => computed[i]?.resolved?.fn.name ?? `step ${i + 1}`, () => undefined);
  return { computed, summary, report: R.buildReportFromSummary(summary) };
}

const report = (ws: string, key: string, v: Record<string, unknown>) => {
  const f = fnOf(ws, key);
  const o = run(ws, key, v as Record<string, number>);
  return R.buildReportFromCalc({
    workspaceName: getWorkspace(ws).name,
    functionName: f.name,
    primaryResultLabel: f.primaryResultLabel,
    refused: !!o.refused,
    inputs: [],
    results: o.outputs.map((x: AnyObj) =>
      'value' in x ? { label: x.label, formattedValue: M.formatOutput(x, 4, 0), isText: false } : { label: x.label, formattedValue: x.text, isText: true },
    ),
    createdAtISO: '2026-11-29T00:00:00.000Z',
  });
};

describe('K13 — timecode uses the exact rate the shorthand stands for', () => {
  it('86 400 frames at 23.98 → TOTAL TIME 3603.6 s, the same as at 23.976', () => {
    near(row(run('timecode', 'fromFrames', { frames: 86400, fps: 23.98 }), 'TOTAL TIME').value, 3603.6, 1e-9);
    near(row(run('timecode', 'fromFrames', { frames: 86400, fps: 23.976 }), 'TOTAL TIME').value, 3603.6, 1e-9);
  });
  it('the report shows TOTAL TIME 3604 s at 23.98', () => {
    assert.equal(shown(run('timecode', 'fromFrames', { frames: 86400, fps: 23.98 }), 'TOTAL TIME'), shown(run('timecode', 'fromFrames', { frames: 86400, fps: 23.976 }), 'TOTAL TIME'));
  });
  it('172 800 frames at 47.95 → 3603.6 s (48000/1001)', () => {
    near(row(run('timecode', 'fromFrames', { frames: 172800, fps: 47.95 }), 'TOTAL TIME').value, 3603.6, 1e-9);
  });
  it('whole rates are unchanged: 86 400 frames at 24 → 3600 s', () => {
    near(row(run('timecode', 'fromFrames', { frames: 86400, fps: 24 }), 'TOTAL TIME').value, 3600, 1e-9);
  });
  it('Timecode → frames 01:00:00 at 23.98: 86 400 frames, REAL ELAPSED TIME 3603.6 s', () => {
    const o = run('timecode', 'toFrames', { hours: 1, mins: 0, secs: 0, fps: 23.98 });
    assert.equal(row(o, 'TOTAL FRAMES').value, 86400);
    near(row(o, 'REAL ELAPSED TIME').value, 3603.6, 1e-9);
  });
  it('the steps divide by the exact rate and say so', () => {
    const s = fnOf('timecode', 'fromFrames').steps({ frames: 86400, fps: 23.98 }).join(' ');
    assert.match(s, /÷ 23\.976 fps \(the exact 24000\/1001 rate for 23\.98\) = 3604 s/);
    const t = fnOf('timecode', 'toFrames').steps({ hours: 1, mins: 0, secs: 0, fps: 23.98 }).join(' ');
    assert.match(t, /÷ 23\.976 = 3604 s of real time/);
    assert.doesNotMatch(t, /÷ 23\.98 =/);
    // A typed 23.976 needs no "exact rate for" aside.
    assert.doesNotMatch(fnOf('timecode', 'fromFrames').steps({ frames: 86400, fps: 23.976 }).join(' '), /rate for/);
  });
});

describe('K14 — the report headlines the answer the function names', () => {
  it('treatment.panels (150 m³, 1.2 → 0.5 s, 2.88 m² at α 0.9) → PANELS NEEDED 11', () => {
    const r = report('treatment', 'panels', { vol: 150, rtCur: 1.2, rtTgt: 0.5, panelArea: 2.88, alpha: 0.9 });
    assert.equal(r.primaryResult?.label, 'PANELS NEEDED');
    assert.equal(r.primaryResult?.formattedValue, '11');
  });
  it('a text answer headlines when the label names it: cable.recgauge → SUGGESTED GAUGE', () => {
    const r = report('cable', 'recgauge', { len: 30, z: 8, maxloss: 1 });
    assert.equal(r.primaryResult?.label, 'SUGGESTED GAUGE');
    assert.match(r.primaryResult?.formattedValue ?? '', /AWG/);
  });
  it('cv70.morespeakers → MORE SPEAKERS THAT FIT, not USABLE BUDGET', () => {
    const r = report('cv70', 'morespeakers', { taps: [10, 10, 10, 10], prated: 250, tapw: 10, hr: 1 });
    assert.equal(r.primaryResult?.label, 'MORE SPEAKERS THAT FIT');
  });
  it('vdrop.drop (30 m of 16 AWG, 3 A, 75 °C) → VOLTAGE DROP, not ROUND-TRIP RESISTANCE', () => {
    const f = fnOf('vdrop', 'drop');
    const w = getWorkspace('vdrop');
    const v: Record<string, number> = {};
    for (const k of f.inputs) v[k] = Number(w.fields.find((x: AnyObj) => x.key === k).placeholder);
    assert.equal(report('vdrop', 'drop', v).primaryResult?.label, 'VOLTAGE DROP');
  });
  const LABELS: [string, string, string][] = [
    ['treatment', 'panels', 'PANELS NEEDED'],
    ['vdrop', 'drop', 'VOLTAGE DROP'],
    ['vdrop', 'gaugeFor', 'DROP-LIMITED AWG (CHECK AMPACITY)'],
    ['sabine', 'rtFromSurfaces', 'RT60'],
    ['cable', 'loss', 'LEVEL LOSS'],
    ['cable', 'recgauge', 'SUGGESTED GAUGE'],
    ['cv70', 'morespeakers', 'MORE SPEAKERS THAT FIT'],
    ['stereomic', 'pathDelay', 'ARRIVAL DELAY Δt'],
    ['reflection', 'comb', 'FIRST NULL'],
    // Added by the sweep of every function (ccode, 2026-11-29).
    ['comb', 'combFromPath', 'FIRST NULL'],
    ['pitch', 'freqToNote', 'NEAREST NOTE'],
    ['ampacity', 'factors', 'COMBINED FACTOR'],
    ['netaudio', 'packetize', 'ON-THE-WIRE RATE'],
    ['convolution', 'cost', 'DIRECT-FORM LOAD (GMAC/s)'],
  ];
  for (const [ws, key, label] of LABELS) {
    it(`${ws}.${key} headlines ${label}, a real output row`, () => {
      const f = fnOf(ws, key);
      assert.equal(f.primaryResultLabel, label);
      assert.ok(f.compute.toString().includes(`'${label}'`), `${label} is an output of ${ws}.${key}`);
    });
  }
  it('the workflow report headlines the last step’s text answer too (Speaker Cable Loss → SUGGESTED GAUGE)', () => {
    const w = tpl('tpl-cable-drop');
    const { report: rep } = finishedRun(w, { 0: { len: manual('30'), z: manual('8'), awg: manual('16') }, 1: { maxloss: manual('1') } });
    assert.equal(rep.primaryResult?.label, 'SUGGESTED GAUGE');
  });
  it('a refused calculation still headlines nothing', () => {
    const r = R.buildReportFromCalc({ workspaceName: 'W', functionName: 'F', primaryResultLabel: 'X', refused: true, inputs: [], results: [{ label: 'X', formattedValue: 'no', isText: true }], createdAtISO: '2026-11-29T00:00:00.000Z' });
    assert.equal(r.primaryResult, undefined);
  });
});

describe('Language fixes — spot check (247 applied; governed allowance copy and the missing quote skipped)', () => {
  it('a sample of the new wording is in place', () => {
    const levels = read('src/screens/lab/calc/workspaces/levels.ts');
    assert.match(levels, /so their resistances simply add\./);
    assert.doesNotMatch(levels, /oppositions/);
    assert.match(read('src/screens/lab/calc/workspaces/speakers.ts'), /before you buy the spool of wire/);
    assert.match(read('src/screens/lab/calc/workspaces/splSafety.ts'), /Work backward from a speaker’s power rating/);
  });
  it('approved allowance copy is unchanged word for word', () => {
    const a = read('src/screens/lab/calc/calcAllowanceCopy.ts');
    // Second sentence: owner 2026-12-25, "Approve all" (was "It resets one week after your first one.").
    assert.ok(a.includes('That was your last free calculation this week (${limit} of ${limit}). Your free calculations reset one week after your first one.'));
    assert.ok(a.includes('After ${limit} you’ll wait for the weekly reset, or Academy membership removes the limit.'));
  });
  it('the ambient row reads “10 °C or less”, never “10 or less °C”', () => {
    for (const key of ['awg', 'factors']) {
      const v = key === 'awg' ? { awg: 12, insul: 90, term: 75, ambient: -40, ccc: 3 } : { insul: 90, ambient: -40, ccc: 3 };
      const steps = fnOf('ampacity', key).steps(v).join(' ');
      assert.match(steps, /the 10 °C or less row/, key);
      assert.doesNotMatch(steps, /10 or less °C/, key);
    }
  });
});
