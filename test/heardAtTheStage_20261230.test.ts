/**
 * WHAT YOU HEAR IS WHAT IS AT THE PROCESSING STAGE (owner 2026-12-30, phone check D3: "seems like sound is
 * starting at display sound image entrance rather than timed to the middle just as it passes the processing
 * stage. If this is the problem check other labs").
 *
 * This runs the drawing's own functions and looks at the first column past the stage: at every moment of the
 * sound it must hold the part of the sound being heard at that moment, on the Gate, Limiter and Compression labs.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import * as G from '../src/screens/lab/gateEventGr.ts';
import * as L from '../src/screens/lab/limiterEventGr.ts';

const ANIM = readFileSync(new URL('../src/screens/lab/fxAnim.tsx', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
type Seg = [number, number]; // x, half height
type Tape = (...a: unknown[]) => void;
function lift(names: string[], scope: Record<string, unknown>): Record<string, Tape & ((...a: number[]) => number)> {
  const parts = names.map((n) => {
    const m = ANIM.match(new RegExp(`function ${n}\\([\\s\\S]*?\\n\\}\\n`));
    assert.ok(m, `${n} not found`);
    return m[0];
  });
  const js = ts.transpileModule(`${parts.join('\n')}\nreturn { ${names.join(', ')} };`, { compilerOptions: { target: ts.ScriptTarget.ES2020 } }).outputText;
  // eslint-disable-next-line @typescript-eslint/no-implied-eval
  return new Function(...Object.keys(scope), js)(...Object.values(scope)) as never;
}
/** A path that keeps each drawn column. */
function draw(f: (p: unknown) => void): Seg[] {
  const out: Seg[] = [];
  f({ moveTo: (x: number, y: number) => out.push([x, -y]), lineTo: () => {} }); // mid = 0: y = −half height
  return out;
}
const flowOf = (a: string, b: string) => ANIM.slice(ANIM.indexOf(a), ANIM.indexOf(b));

// The phone's picture: IN and OUT, px.
const IN = 130;
const OUT = 200;
const A = 50;

const EVENTS = [
  { lab: 'gate', M: G, front: 'gateTripFront', tape: 'gateEventTape', amp: G.gateEventAmp, frac: G.gateLevelFrac, ms: G.GATE_EVENT_MS, period: G.GATE_EVENT_PERIOD_MS, prof: G.gateEventGrProfile(-35, -40, 0, 100) },
  { lab: 'limiter', M: L, front: 'limitTripFront', tape: 'limitEventTape', amp: L.limitEventAmp, frac: L.limitLevelFrac, ms: L.LIMIT_EVENT_MS, period: L.LIMIT_EVENT_PERIOD_MS, prof: L.limitEventGrProfile(-30, 100) },
] as const;

for (const E of EVENTS) {
  describe(`${E.lab}: the SOUND EVENT is heard as it crosses the stage`, () => {
    const F = lift([E.front, E.tape], E.M as unknown as Record<string, unknown>);
    const sPx = OUT / 2200;
    const colMs = 1 / sPx;
    const at = (u: number, side: 'in' | 'out') => {
      const front = F[E.front](u, IN, sPx);
      return draw((p) => (side === 'in' ? F[E.tape](p, 0, IN, 0, front, sPx, A, 0, null) : F[E.tape](p, 0, OUT, IN, front, sPx, A, 0, E.prof)));
    };
    it('the moment it sounds, its front is AT the stage: at IN’s last column, not yet on OUT', () => {
      const xs = at(0, 'in').map((s) => s[0]);
      assert.ok(Math.max(...xs) > IN - 1.01, `front at ${Math.max(...xs)} of ${IN}`);
      assert.equal(at(0, 'out').filter((s) => s[0] < 100).length, 0, 'nothing has come through yet');
    });
    it('at every moment, OUT’s first column is the sound heard within that column’s time', () => {
      for (let u = 0; u < E.period; u += 7) {
        const first = at(u, 'out').find((s) => s[0] < 1)?.[1] ?? 0;
        let lo = 1e9;
        let hi = 0;
        for (let m = u - colMs - 1; m <= u + 1; m += 0.5) {
          const i = Math.floor(m);
          const a = i >= 0 && i < E.ms ? E.amp(m) * Math.pow(10, -E.prof[i] / 20) : 0;
          const y = A * E.frac(a);
          lo = Math.min(lo, y);
          hi = Math.max(hi, y);
        }
        assert.ok(first >= lo - 1.5 && first <= hi + 1.5, `u ${u}: drawn ${first}, heard ${lo}..${hi}`);
      }
    });
    it('the picture never stands empty: some sound is on it at every moment', () => {
      for (let u = 0; u < E.period; u += 20) assert.ok(at(u, 'in').length + at(u, 'out').length > 0, `u ${u}`);
    });
    it('the drawing passes IN’s length to the front, and the GR model runs on the real period', () => {
      const flow = E.lab === 'gate' ? flowOf('function GateFlow(', 'const LIMIT_SPAN_MS') : flowOf('function LimitFlow(', 'export function FxAnimHero(');
      assert.equal((flow.match(new RegExp(`${E.front}\\(u, inLen, sPx\\)`, 'g')) ?? []).length, 4);
      assert.match(flow, new RegExp(`const tapeMs = ${E.lab === 'gate' ? 'GATE' : 'LIMIT'}_EVENT_PERIOD_MS;`));
    });
  });
}

describe('the CLICK is heard as it crosses the stage (Gate, Limiter, Compression)', () => {
  const F = lift(['gateClickTape', 'limitClickTape', 'compClickTape'], { gateLevelFrac: () => 1, limitLevelFrac: () => 1, compLevelFrac: () => 1 });
  for (const [name, bpm] of [['gateClickTape', 90], ['limitClickTape', 120], ['compClickTape', 120], ['gateClickTape', 180], ['compClickTape', 61]] as const) {
    it(`${name} at ${bpm} BPM: at each beat a click stands at the stage`, () => {
      const P = 60000 / bpm;
      const msPerPx = (2 * P) / OUT;
      for (let k = 0; k < 5; k++) {
        const now = k * P + IN * msPerPx + 0.25 * msPerPx; // the labs' lead (a quarter column on: not on a column's seam)
        const xs = [...draw((p) => F[name](p, 0, IN, 0, now, msPerPx, 1, P, A, 0)), ...draw((p) => F[name](p, IN, IN + OUT, IN, now, msPerPx, 1, P, A, 0))].map((s) => s[0]);
        assert.ok(xs.some((x) => Math.abs(x - IN) <= 1), `beat ${k}: clicks at ${xs}`);
      }
    });
  }
  it('all three labs draw with that lead', () => {
    assert.match(flowOf('function GateFlow(', 'const LIMIT_SPAN_MS'), /const leadMs = click \? inLen \* msPerPx : 0;/);
    assert.match(flowOf('function LimitFlow(', 'export function FxAnimHero('), /const leadMs = click \? inLen \* msPerPx : 0;/);
    const comp = flowOf('function CompFlow(', 'function DistFlow(');
    assert.equal((comp.match(/hitNowMs\(clock\.value, g\) \+ inLen \* grMsPerPx, grMsPerPx/g) ?? []).length, 2);
    assert.match(comp, /const now = hitNowMs\(clock\.value, g\) \+ \(ping \? inLen \* grMsPerPx : 0\);/);
  });
});

describe('the LIMITER at CEILING −15 dB does nothing: the fast start heard is the sound’s own', () => {
  it('the GR is 0 at every moment; the event itself fades in over 10 ms, then drops 12 dB after its loud start', () => {
    assert.ok(L.limitEventGrProfile(-15, 100).every((g) => g === 0));
    assert.ok(L.limitEventLevelDb(5) < L.LIMIT_EVENT_PEAK_DB - 3);
    assert.equal(Math.round(L.limitEventLevelDb(12)), -20);
    assert.equal(Math.round(L.limitEventLevelDb(200)), -32);
  });
});
