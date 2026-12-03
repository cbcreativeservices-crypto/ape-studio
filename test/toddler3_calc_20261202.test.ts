/**
 * Rulings fix round, area calc (2026-12-02) — the seven calculator HOLDs from
 * the two toddler runs, each decided by the owner's rule ("best for learning,
 * understanding and cognition"; calculators are the source of truth, D53).
 *
 * R1 70 V HEADROOM has an upper limit: 0–10 dB (real design keeps 1–3 dB).
 * R2 Saved Projects refuse an impossible value at SAVE (negative length,
 *    power, impedance, frequency, time; a temperature below absolute zero).
 * R3 Speaker Cable WIRE GAUGE outside 0–40: the answer card uses the field's
 *    own words, not "check for zeros or reversed inputs".
 * R4 Network-audio BIT DEPTH has a range: 8–32 bits.
 * R5 ⤵ USE then change the unit: the value CONVERTS (exactly), never "10 ft".
 * R6 Calc Lab RECENT counts templates (the runner records them).
 * R7 Small fixed-size ✕ ▲▼ keys and step pips cap their text size.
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
const U: AnyObj = await import('../src/screens/lab/calc/calcUnits.ts');
const CAT: AnyObj = await import('../src/screens/lab/calc/workflowCatalog.ts');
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
const field = (ws: string, key: string) => getWorkspace(ws).fields.find((f: AnyObj) => f.key === key);
const answers = (r: AnyObj) => !r.computeError && r.outputs.length > 0;

describe('R1 — 70 V HEADROOM is refused past 10 dB, in words', () => {
  const load = (hr: number) => run('cv70', 'load', { taps: Array(12).fill(10), prated: 250, vline: 70.7, hr });
  const more = (hr: number) => run('cv70', 'morespeakers', { taps: Array(12).fill(10), prated: 250, tapw: 10, hr });

  it('the limit is 0–10 dB, from one shared constant', () => {
    assert.deepEqual([...U.CALC_LIMITS.cvHeadroomDb], [0, 10]);
    assert.deepEqual([...field('cv70', 'hr').range], [0, 10]);
    assert.equal(field('cv70', 'hr').rangeMsg, U.CV_HEADROOM_OUTSIDE_LIMIT);
  });
  it('40 dB (an amp 10,000× the load) and 3,100 dB ("— W") are refused in words', () => {
    for (const hr of [10.5, 40, 3100]) {
      for (const r of [load(hr), more(hr)]) {
        assert.equal(r.computeError, true, `hr ${hr}`);
        assert.equal(r.inputError, U.CV_HEADROOM_OUTSIDE_LIMIT);
      }
    }
    assert.match(U.CV_HEADROOM_OUTSIDE_LIMIT, /^HEADROOM must be from 0 to 10 dB\./);
    assert.doesNotMatch(U.CV_HEADROOM_OUTSIDE_LIMIT, /→|->/);
  });
  it('real headroom still answers: 0, the 1 dB default, 3 dB and the 10 dB edge', () => {
    for (const hr of [0, 1, 3, 10]) assert.ok(answers(load(hr)) && answers(more(hr)), `hr ${hr}`);
    assert.ok(Number(field('cv70', 'hr').placeholder) <= 10);
  });
});

describe('R3 — WIRE GAUGE outside 0–40: the card says the field\'s words', () => {
  const WORDS = 'Enter a wire gauge from 0 to 40 AWG.';
  it('50 AWG is refused with "Enter a wire gauge from 0 to 40 AWG." on both gauge calculators', () => {
    for (const awg of [41, 50, 1000]) {
      const loss = run('cable', 'loss', { len: 30, awg, z: 8, pamp: 500 });
      const maxlen = run('cable', 'maxlen', { awg, z: 8, maxloss: 0.5 });
      for (const r of [loss, maxlen]) {
        assert.equal(r.computeError, true);
        assert.equal(r.inputError, WORDS, `awg ${awg}`);
      }
    }
  });
  it('the field row shows the same sentence (domain message, not a second warn)', () => {
    const f = field('cable', 'awg');
    assert.equal(U.domainMsg(f, 50), WORDS);
    assert.equal(f.warn, undefined);
  });
  it('real gauges still answer (0, 16, 40, and a fraction rounded)', () => {
    for (const awg of [0, 16, 15.6, 40]) assert.ok(answers(run('cable', 'loss', { len: 30, awg, z: 8, pamp: 500 })), `awg ${awg}`);
  });
});

describe('R4 — network BIT DEPTH runs 8–32 bits', () => {
  const bw = (bitdepth: number) => run('netaudio', 'bandwidth', { channels: 64, sr: 48000, bitdepth });
  const pk = (bitdepth: number) => run('netaudio', 'packetize', { channels: 64, sr: 48000, bitdepth, packetms: 0.001 });
  it('91 bits (and 33, 7, 0) are refused in words', () => {
    assert.deepEqual([...U.CALC_LIMITS.netBitDepth], [8, 32]);
    for (const b of [91, 33, 7, 0]) {
      for (const r of [bw(b), pk(b)]) {
        assert.equal(r.computeError, true, `bits ${b}`);
        assert.equal(r.inputError, U.NET_BIT_DEPTH_OUTSIDE_LIMIT);
      }
    }
    assert.match(U.NET_BIT_DEPTH_OUTSIDE_LIMIT, /^BIT DEPTH must be from 8 to 32 bits\./);
  });
  it('16, 24 and 32 bits still answer; 64 × 48 kHz × 24 bit = 73.728 Mbit/s', () => {
    for (const b of [8, 16, 24, 32]) assert.ok(answers(bw(b)) && answers(pk(b)), `bits ${b}`);
    const raw = bw(24).outputs.find((o: AnyObj) => 'value' in o);
    assert.ok(Math.abs(raw.value - 64 * 48000 * 24) < 1e-6);
  });
});

describe('R2 — Saved Projects refuse an impossible value at SAVE', () => {
  it('negative length, power, impedance, frequency and time are refused', () => {
    for (const k of ['length', 'power', 'impedance', 'frequency', 'time']) {
      assert.equal(U.projectValueProblem(k, -10), U.NEGATIVE_MSG, k);
      assert.equal(U.projectValueProblem(k, 0), null, k);
      assert.equal(U.projectValueProblem(k, 10), null, k);
    }
  });
  it('signed kinds keep their negatives (SPL, voltage, percent, sensitivity, number/LUFS)', () => {
    for (const k of ['spl', 'voltage', 'percent', 'sensitivity', 'number']) assert.equal(U.projectValueProblem(k, -14), null, k);
  });
  it('a temperature below absolute zero is refused, in °C or °F; −40 °C is fine', () => {
    const [c, f] = U.unitsFor('temperature');
    assert.match(U.projectValueProblem('temperature', c.toBase(-300)), /absolute zero/);
    assert.match(U.projectValueProblem('temperature', f.toBase(-500)), /absolute zero/);
    assert.equal(U.projectValueProblem('temperature', c.toBase(-40)), null);
    assert.equal(U.projectValueProblem('temperature', f.toBase(-459)), null);
  });
  it('the editor refuses before writing, names the row, and warns under the row while typing', () => {
    const src = read('src/screens/lab/calc/CalcProjectsScreen.tsx');
    const save = slice(src, 'const saveProjectOnce = async', 'const setVal =');
    const check = save.indexOf('projectValueProblem(kind, base)');
    const refuse = save.indexOf("'Fix a value first'");
    const write = save.indexOf('workflowStore.saveProject(');
    assert.ok(check > 0 && refuse > check && write > refuse, 'refused before the write');
    assert.match(save, /impossible\.push\(`\$\{label\}: \$\{problem\}`\)/);
    assert.ok(save.includes("`${impossible.join('\\n')}\\n\\nNothing was saved. Fix "), 'one-line template, escaped newlines');
    assert.match(src, /projectValueProblem\(kind\.kind, unit\.toBase\(typedVal\)\)/);
    assert.match(src, /\{rowProblem \? <Text style=\{styles\.warnText\}>⚠ \{rowProblem\}<\/Text> : null\}/);
  });
});

describe('R5 — ⤵ USE then cycle the unit: the value converts exactly', () => {
  const lengths = U.unitsFor('length');
  it('a used 10 m reads 32.8084 ft, never "10 ft"', () => {
    const used = { raw: '10', unitIdx: 0, baseValue: 10 };
    const ft = lengths.findIndex((u: AnyObj) => u.id === 'ft');
    assert.equal(U.usedValueOnCycle(used, '10', 0, lengths[ft], 'length'), U.fmtCarried(10 / 0.3048, 'length'));
    assert.equal(U.usedValueOnCycle(used, '10', 0, lengths[ft], 'length'), '32.8084');
  });
  it('round the whole unit list and back gives the very text USE wrote (no drift)', () => {
    const base = 12.3456789; // more figures than the 6 the box shows
    let rec = { raw: U.fmtCarried(base, 'length'), unitIdx: 0, baseValue: base };
    const first = rec.raw;
    for (let i = 0; i < lengths.length * 3; i++) {
      const next = (rec.unitIdx + 1) % lengths.length;
      const text = U.usedValueOnCycle(rec, rec.raw, rec.unitIdx, lengths[next], 'length');
      assert.notEqual(text, null);
      // Each text is the exact quantity in that unit, to 6 figures.
      assert.equal(text, U.fmtCarried(lengths[next].fromBase(base), 'length'));
      rec = { ...rec, raw: text, unitIdx: next };
    }
    assert.equal(rec.unitIdx, 0);
    assert.equal(rec.raw, first);
  });
  it('typed-over digits stay digits (different text, or the text sits in another unit)', () => {
    const used = { raw: '10', unitIdx: 0, baseValue: 10 };
    assert.equal(U.usedValueOnCycle(used, '12', 0, lengths[1], 'length'), null);
    assert.equal(U.usedValueOnCycle(used, '10', 1, lengths[2], 'length'), null);
    assert.equal(U.usedValueOnCycle(undefined, '10', 0, lengths[1], 'length'), null);
  });
  it('the workspace remembers what USE wrote and converts on the unit chip', () => {
    const src = read('src/screens/lab/calc/CalcWorkspaceScreen.tsx');
    assert.match(src, /usedRef\.current\[f\.key\] = \{ raw: text, unitIdx: curIdx, baseValue: chain\.baseValue \}/);
    const cycle = slice(src, 'onCycleUnit={() => {', 'onFocus={pinInputs}');
    assert.match(cycle, /usedValueOnCycle\(used, rawRef\.current\[f\.key\] \?\? '', curIdx, units\[nextIdx\], f\.quantity\)/);
    assert.match(cycle, /setUnitIdx\(\(u\) => \(\{ \.\.\.u, \[f\.key\]: nextIdx \}\)\)/);
  });
});

describe('R6 — RECENT counts templates', () => {
  const t = CAT.WORKFLOW_TEMPLATES;
  const mine = [{ id: 'mine-1', name: 'Mine 1' }, { id: 'mine-2', name: 'Mine 2' }];
  it('a template run last is the RECENT card (not my first workflow)', () => {
    assert.equal(CAT.pickRecentWorkflow([t[3].id, 'mine-2'], mine).id, t[3].id);
  });
  it('the newest recent that still exists wins; a deleted id is skipped', () => {
    assert.equal(CAT.pickRecentWorkflow(['gone', 'mine-2', t[0].id], mine).id, 'mine-2');
  });
  it('no recents: the top of my list as before; nothing at all: no card', () => {
    assert.equal(CAT.pickRecentWorkflow([], mine).id, 'mine-1');
    assert.equal(CAT.pickRecentWorkflow([], []), null);
    assert.equal(CAT.pickRecentWorkflow([t[1].id], []).id, t[1].id);
  });
  it('Calc Lab uses it, and the runner opens templates by id', () => {
    assert.match(read('src/screens/lab/calc/CalcLabScreen.tsx'), /setRecent\(pickRecentWorkflow\(ids, list\)\)/);
    assert.match(read('src/screens/lab/calc/CalcWorkflowRunScreen.tsx'), /WORKFLOW_TEMPLATES\.find\(\(w\) => w\.id === route\.params\.id\)/);
  });
});

describe('R7 — small fixed-size keys cap their text size', () => {
  const CAP = 'maxFontSizeMultiplier={BACK_GLYPH_MAX_SCALE}';
  it('Projects ✕, Workflow editor ▲ ▼ ✕, Workflows ▲▼ and the runner step pips', () => {
    assert.ok(read('src/screens/lab/calc/CalcProjectsScreen.tsx').includes(`<Text style={styles.removeBtnText} ${CAP}>✕</Text>`));
    assert.ok(read('src/screens/lab/calc/CalcWorkflowEditScreen.tsx').includes(`<Text style={[styles.stepBtnText, danger && styles.stepBtnTextDanger]} ${CAP}>{label}</Text>`));
    const wf = read('src/screens/lab/calc/CalcWorkflowsScreen.tsx');
    assert.ok(wf.includes(`<Text style={styles.orderBtnText} ${CAP}>▲</Text>`));
    assert.ok(wf.includes(`<Text style={styles.orderBtnText} ${CAP}>▼</Text>`));
    const runSrc = read('src/screens/lab/calc/CalcWorkflowRunScreen.tsx');
    assert.equal(runSrc.split(`styles.stepPipText, `).length - 1, 2);
    assert.equal((runSrc.match(/stepPipTextCurrent\]\} maxFontSizeMultiplier=\{BACK_GLYPH_MAX_SCALE\}>/g) ?? []).length, 2);
  });
});
