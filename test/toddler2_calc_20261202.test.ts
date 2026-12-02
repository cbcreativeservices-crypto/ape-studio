/**
 * Toddler bug-test PASS 2, area calc (2026-12-02).
 *
 * 1. Sabine — RT60 from volume & absorption with TOTAL ABSORPTION A = 0 ended
 *    in the generic "check for zeros" error, not a field sentence. Refused in
 *    words now, on rtFromVA ONLY: the same field is the optional current
 *    absorption of "Absorption needed", where 0 is a real entry.
 * 2. Eyring — −ln(1−ā) through Math.log1p: below ā ≈ 1e-16 (1 − ā == 1 in
 *    floating point) the RT60 was −∞ / NaN. Valid results are unchanged.
 * 3. Workflow runner's members-only copy names CALC_WEEKLY_LIMIT, not a typed 5.
 * 4. Share sheets in the calculators go through lib/shareSheet (the
 *    leave-the-app mute must not fire for a sheet the app opened).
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
const { fmt } = await import('../src/screens/lab/calc/calcUnits.ts');
const num = (r: AnyObj, label: string) => r.outputs.find((o: AnyObj) => o.label === label)?.value;

describe('Sabine RT60 from volume & absorption: A = 0 is refused in words', () => {
  it('A = 0 → "TOTAL ABSORPTION A must be above 0."', () => {
    const r = run('sabine', 'rtFromVA', { vol: 100, absA: 0 });
    assert.equal(r.computeError, true);
    assert.equal(r.inputError, 'TOTAL ABSORPTION A must be above 0.');
    assert.equal(r.outputs.length, 0);
  });
  it('a real absorption still answers (0.161 × 100 ÷ 54)', () => {
    const r = run('sabine', 'rtFromVA', { vol: 100, absA: 54 });
    assert.equal(r.computeError, false);
    assert.ok(Math.abs(num(r, 'RT60') - (0.161 * 100) / 54) < 1e-3);
  });
  it('Absorption needed still takes a current absorption of 0 (no field-level refusal)', () => {
    const r = run('sabine', 'neededA', { vol: 100, targetRt: 0.3, absA: 0 });
    assert.equal(r.computeError, false);
    assert.ok(Math.abs(num(r, 'ABSORPTION TO ADD') - num(r, 'ABSORPTION NEEDED')) < 1e-9);
  });
});

describe('Eyring: −ln(1−ā) via Math.log1p', () => {
  it('a vanishing ā gives a finite RT60 equal to Sabine, not −∞ / NaN', () => {
    const r = run('eyring', 'eyring', { vol: 120, surf: 160, aBar: 1e-17 });
    assert.equal(r.computeError, false);
    const e = num(r, 'RT60 (EYRING)');
    const s = num(r, 'RT60 (SABINE)');
    assert.ok(Number.isFinite(e) && e > 0, String(e));
    assert.ok(Math.abs(e - s) / s < 1e-9);
  });
  it('the worked example is unchanged (ā = 0.30: Sabine 0.4025 s, Eyring 0.3385 s)', () => {
    const r = run('eyring', 'eyring', { vol: 120, surf: 160, aBar: 0.3 });
    assert.equal(fmt(num(r, 'RT60 (SABINE)')), '0.4025');
    assert.equal(fmt(num(r, 'RT60 (EYRING)')), '0.3385');
  });
  it('no Math.log(1 − x) left in the Eyring code', () => {
    for (const f of ['roomsAdvanced.ts', 'roomsMusic.ts']) {
      assert.doesNotMatch(read(`src/screens/lab/calc/workspaces/${f}`), /Math\.log\(1 - /, f);
    }
  });
});

describe('workflow runner members-only copy uses CALC_WEEKLY_LIMIT', () => {
  it('no typed "5 free calculations"; the constant is imported and still 5', async () => {
    const src = read('src/screens/lab/calc/CalcWorkflowRunScreen.tsx');
    assert.doesNotMatch(src, /\b5 free calculations/);
    assert.match(src, /with \{CALC_WEEKLY_LIMIT\} free calculations a week; membership removes that limit\./);
    assert.match(src, /import \{ CALC_WEEKLY_LIMIT \} from '\.\.\/\.\.\/\.\.\/features\/lab\/calcUsage';/);
    assert.match(read('src/features/lab/calcUsage.ts'), /export const CALC_WEEKLY_LIMIT = 5;/);
  });
});

describe('calculator share sheets go through lib/shareSheet', () => {
  const files = ['CalcResultsScreen.tsx', 'CalcWorkflowRunScreen.tsx', 'CalcWorkspaceScreen.tsx', 'shareImage.ts'];
  const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  it('no raw sheet call outside openSystemSheet / shareText', () => {
    for (const f of files) {
      const code = strip(read(`src/screens/lab/calc/${f}`));
      const raw = code.match(/(?<!openSystemSheet\(\(\) => )\b(Share\.share|sh\.shareAsync)\(/g) ?? [];
      assert.deepEqual(raw, [], f);
      assert.match(code, /from '\.\.\/\.\.\/\.\.\/lib\/shareSheet'/, f);
    }
  });
  it('the three text shares use shareText', () => {
    assert.match(read('src/screens/lab/calc/CalcResultsScreen.tsx'), /shareTextSheet\(\{ message: summaryToText\(r\) \}\)/);
    assert.match(read('src/screens/lab/calc/CalcWorkflowRunScreen.tsx'), /shareTextSheet\(\{ message: summaryToText\(summary\) \}\)/);
    assert.match(read('src/screens/lab/calc/CalcWorkspaceScreen.tsx'), /shareTextSheet\(\{ message: reportToText\(report\) \}\)/);
  });
  it('shareImage wraps both the iOS image+text share and the expo-sharing file share', () => {
    const s = read('src/screens/lab/calc/shareImage.ts');
    assert.match(s, /await openSystemSheet\(\(\) => Share\.share\(\{ url: uri, message \}, \{ dialogTitle \}\)\);/);
    assert.match(s, /await openSystemSheet\(\(\) => sh\.shareAsync\(uri, \{ mimeType: 'image\/png', dialogTitle, UTI: 'public\.png' \}\)\);/);
    assert.doesNotMatch(s, /expectSystemSheet\(/);
  });
});
