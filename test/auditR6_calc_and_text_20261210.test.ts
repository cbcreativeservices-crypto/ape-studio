/**
 * Audit R6 (Comp B, returned 2026-12-10): the calculator and app text findings
 * that held up against the code. The calculators are RUN, not read.
 * (wording updated 2026-12-24, text audit)
 * wording updated 2026-12-25, owner "Approve all"
 */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { registerHooks } from 'node:module';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { existsSync } from 'node:fs';

registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith('.') && !/\.(ts|tsx|js|mjs|cjs|json)$/.test(specifier) && context.parentURL) {
      const base = path.dirname(fileURLToPath(context.parentURL));
      for (const ext of ['.ts', '.tsx', '/index.ts']) {
        const p = path.resolve(base, specifier + ext);
        if (existsSync(p)) return next(pathToFileURL(p).href, context);
      }
    }
    return next(specifier, context);
  },
});

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WS = path.join(ROOT, 'src/screens/lab/calc/workspaces');
const load = async (file: string) => (await import(pathToFileURL(path.join(WS, file)).href)) as Record<string, unknown>;
async function run(file: string, ws: string, fn: string, v: Record<string, number>) {
  const mod = await load(file);
  const all = Object.values(mod).filter(Array.isArray).flat() as any[];
  const f = all.find((w) => w?.id === ws)?.functions.find((x: any) => x.key === fn);
  assert.ok(f, `${ws}.${fn}`);
  return { out: f.compute(v) as any[], steps: (f.steps(v) as string[]).join('\n') };
}

describe('audit R6: calculators', () => {
  it('one hour at 29.97 explains 3600 s above 3599 whole seconds', async () => {
    const r = await run('digitalAdv.ts', 'timecode', 'fromFrames', { frames: 107892, fps: 29.97 });
    assert.equal(r.out[1].value, 3599);
    assert.match(r.steps, /The 3600 s above is rounded up\. WHOLE SECONDS reads 3599 because the last second is not finished\./);
    const whole = await run('digitalAdv.ts', 'timecode', 'fromFrames', { frames: 2400, fps: 24 });
    assert.match(whole.steps, /= 100 s\./);
    assert.doesNotMatch(whole.steps, /rounded up/);
  });
  it('a link margin below 0 dB says the link will not work', async () => {
    const at = (rxsens: number) => run('micsRf.ts', 'rflink', 'budget', { ptx: -20, gtx: 0, grx: 0, dist: 5000, freqMHz: 900, rxsens });
    assert.match((await at(-100)).steps, /-25\.51 dB\. Below 0 dB .* will not work even in free space/);
    assert.match((await at(-130)).steps, /Under ~10 dB is risky/);
    assert.match((await at(-150)).steps, /Workable free-space margin/);
  });
  it('the dominance verdict follows the half-dB rule it states', async () => {
    const at = async (lb: number) => (await run('splSafety.ts', 'spladd', 'dominance', { la: 100, lb })).out[1].text as string;
    assert.match(await at(90), /adds only 0\.4139 dB, which is under half a dB\./);
    assert.match(await at(91), /both matter/);
  });
  it('steps read correctly at the values that broke them', async () => {
    assert.match((await run('levels.ts', 'level', 'pctToDb', { pct: 80 })).steps, /^A change of 80% means/);
    assert.match((await run('levels.ts', 'qbw', 'octFromQ', { q: 1.414 })).steps, /= 1 octave\./);
    assert.match((await run('levels.ts', 'qbw', 'geoCenter', { flo: 1000, fhi: 1000 })).steps, /are the same\./);
    assert.match((await run('levels.ts', 'qbw', 'geoCenter', { flo: 100, fhi: 400 })).steps, /sits above the musical middle/);
    assert.match((await run('splSafety.ts', 'spladd', 'needed', { delta: 8 })).steps, /^An increase of 8 dB is/);
    assert.match((await run('roomsMusic.ts', 'pitch', 'freqToNote', { f: 261.63, ref: 440 })).steps, /leftover \(60\.000293 − 60\) × 100 = 0\.0293 cents/);
  });
});

describe('audit R6: the owner’s three rulings (2026-12-10, "Yes, all three")', () => {
  const src = (p: string) => readFileSync(path.join(ROOT, 'src', p), 'utf8').replace(/\r\n/g, '\n');
  it('horse: only a system made for it, approved by the event, the rider and the vet', () => {
    const t = src('screens/lab/miking/lessons/b16MotorHorseWater/lesson.ts');
    assert.doesNotMatch(t, /the owner’s and the organizer’s|the rider, the owner and the organizer|nothing on a horse/);
    assert.ok((t.match(/the event, the rider and the vet/g) ?? []).length >= 6);
  });
  it('upright bass bridge: never', () => {
    for (const l of ['c06bBassBowed', 'e15JazzCombo']) assert.doesNotMatch(src(`screens/lab/miking/lessons/${l}/lesson.ts`), /unless the owner approves|maker’s approval|Ask the owner; use a stand/, l);
  });
  it('gate chatter: HOLD stops it; a longer RELEASE only makes the gate close more gently', () => {
    // Ruling 2026-12-10 unchanged; its words: owner 2026-12-25, "Approve all".
    assert.match(src('features/lab/labEndContent.ts'), /HOLD stops a gate from chattering .* A longer RELEASE only makes the gate close more gently\./);
    for (const p of ['features/lab/understandingChecks.ts', 'screens/lab/fxLabConfigs.tsx']) assert.doesNotMatch(src(p), /HOLD or lengthen the RELEASE|longer RELEASE, or some HOLD/, p);
  });
});

describe('audit R6: app text', () => {
  it('the safety and grounding labs say ground pin and grounded (US English); protective earth (PE) stays', () => {
    let read = 0;
    for (const lab of ['safety', 'grounding']) {
      const dir = path.join(ROOT, 'src/screens/lab', lab);
      for (const f of readdirSync(dir, { recursive: true }) as string[]) {
        if (!/(^|\/)data\/.*\.ts$|Guides\w*\.ts$/.test(f.split(path.sep).join('/'))) continue;
        read += 1;
        assert.doesNotMatch(readFileSync(path.join(dir, f), 'utf8').replace(/\r\n/g, '\n'), /\bearthed\b|\bearth (pin|rod)/i, f);
      }
    }
    assert.ok(read > 20, `${read} files read`);
  });
  it('the cello text keeps the A string on the cellist’s left (the R6 finding was wrong)', () => {
    // Seen from the front, scroll up, the C string is on the viewer's left, so it is on the player's RIGHT.
    assert.match(readFileSync(path.join(ROOT, 'src/screens/lab/miking/lessons/c09cCello/copy.ts'), 'utf8').replace(/\r\n/g, '\n'), /left \(the A-string side\) or right \(the bow-arm side\)/);
  });
});
