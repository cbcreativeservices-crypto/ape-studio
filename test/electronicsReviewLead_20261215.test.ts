/**
 * Electronics Workbench lab — the lead's own fixes from the expert + learning-design review of 2026-12-15, in the
 * files no lesson group owns (shared engines, the cards page, the lab's checker), and the lab-wide rules the review
 * set. Findings: EWREV_CG-1.md (CG-1-001, CG-1-030), EWREV_EX-B.md (EX-B-009, engine part), EWREV_EX-C.md
 * (EX-C-008), and the lead's own count (LEAD-LEN: the right answer was the single longest choice in 39 of the 60
 * quick checks).
 *
 * Run alone: node --test --test-timeout=120000 test/electronicsReviewLead_20261215.test.ts
 */
// wording updated 2026-12-24, text audit
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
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
const EW = '../src/screens/lab/electronics/';
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

const FMT = await import(`${EW}engine/fmt.ts`);
const SCOPE = await import(`${EW}engine/scope.ts`);
const { lessonProblems } = await import('./support/electronicsLessonChecks.ts');

const LESSONS: AnyRec[] = [];
for (let n = 1; n <= 20; n++) {
  const nn = String(n).padStart(2, '0');
  LESSONS.push((await import(`${EW}data/lesson${nn}.ts`))[`LESSON_${nn}`]);
}

/** How many of a lesson's quick checks have the right answer as the single longest choice. */
function longestRight(L: AnyRec): string[] {
  const out: string[] = [];
  for (const c of L.checks) {
    const lens = c.choices.map((x: AnyRec) => x.text.length);
    const right = c.choices.findIndex((x: AnyRec) => x.id === c.correctId);
    const max = Math.max(...lens);
    if (lens[right] === max && lens.filter((l: number) => l === max).length === 1) out.push(c.id);
  }
  return out;
}

describe('LEAD-LEN: a quick check cannot be passed by picking the longest line', () => {
  for (const L of LESSONS) {
    it(`Lesson ${L.num}: the right answer is the single longest choice in at most one of its checks`, () => {
      const hits = longestRight(L);
      assert.ok(hits.length <= 1, `Lesson ${L.num}: right answer is the longest choice in ${hits.join(', ')}`);
    });
  }

  it('lab-wide: in at most a third of the 60 checks (it was 39 of 60)', () => {
    const total = LESSONS.reduce((n, L) => n + L.checks.length, 0);
    const hits = LESSONS.reduce((n, L) => n + longestRight(L).length, 0);
    assert.equal(total, 60);
    assert.ok(hits <= 20, `${hits} of ${total}`);
  });
});

describe('CG-1-001: a cards lesson opens with its drawing', () => {
  it('THE DRAWING comes before WHY THIS MATTERS and KEY IDEAS on the cards page', () => {
    const src = read(`${EW}pages/CardsLessonPage.tsx`);
    const at = (t: string) => src.indexOf(`<Section title="${t}">`);
    for (const t of ['THE DRAWING', 'WHY THIS MATTERS', 'KEY IDEAS', 'TRY IT']) assert.ok(at(t) > 0, t);
    assert.ok(at('THE DRAWING') < at('WHY THIS MATTERS'));
    assert.ok(at('WHY THIS MATTERS') < at('KEY IDEAS'));
    assert.ok(at('KEY IDEAS') < at('TRY IT'));
  });
});

describe('EX-B-009: a probe mismatch makes the VOLTAGE readings wrong, not every number', () => {
  const SINE_1K = { wave: 'sine', freq: 1000, peak: 1, offset: 0 } as const;
  const settings = (probe: string, scopeSet: string, voltsPerDiv: number): AnyRec => ({
    timePerDiv: 0.0005,
    channel: { voltsPerDiv, coupling: 'dc', probe, scopeSet },
    trigger: { level: 0, slope: 'rising' },
    clipAt: 'gnd',
    referencePoint: 'gnd',
  });

  it('the engine’s message names the voltage and says time and frequency stay true', () => {
    for (const [probe, set, vdiv, word] of [['x10', 'x1', 0.5, 'small'], ['x1', 'x10', 5, 'large']] as const) {
      const v = SCOPE.scopeView(SINE_1K, settings(probe, set, vdiv));
      assert.equal(v.ok, true, JSON.stringify(v));
      assert.match(v.probeMessage, new RegExp(`every voltage on the screen is ten times too ${word}\\. The time and frequency readings stay true\\.`));
      assert.doesNotMatch(v.probeMessage, /every number/);
    }
  });
});

describe('EX-C-008: a microamp bench prints its zero in microamps', () => {
  it('fmtAmps keeps "0 mA" by default and prints "0 µA" when the bench works in microamps', () => {
    assert.equal(FMT.fmtAmps(0), '0 mA');
    assert.equal(FMT.fmtAmps(0, 4, 'µA'), '0 µA');
    assert.equal(FMT.fmtAmps(0.0005, 4, 'µA'), '500 µA');
    assert.equal(FMT.fmtAmps(0.005, 4, 'µA'), '5 mA');
  });

  it('Lesson 9’s I and Lesson 10’s transformer currents use it', async () => {
    const M9 = await import(`${EW}benches/lesson09Model.ts`);
    const M10 = await import(`${EW}benches/lesson10Model.ts`);
    assert.match(read(`${EW}benches/lesson09Model.ts`), /const i = pt\.ok \? microAmps\(pt\.amps\) : NO_READING;/);
    const src10 = read(`${EW}benches/lesson10Model.ts`);
    assert.match(src10, /pri = \{ v: volts\(0\), a: microAmps\(0\), p: null \};/);
    assert.match(src10, /a: microAmps\(t\.secondaryAmps \?\? Number\.NaN\)/);
    assert.ok(M9 && M10);
  });
});

describe('CG-1-030: the closed PROBES key shows the word the guide uses', () => {
  it('IN SERIES shortens to SERIES on the dock key and on the display', () => {
    const src = read(`${EW}benches/lesson05Model.ts`);
    assert.match(src, /\{ id: 'in_series', label: 'IN SERIES', short: 'SERIES' \}/);
    assert.doesNotMatch(src, /IN LOOP/);
  });
});

describe('the guide step budget set by the review', () => {
  const fake = (L: AnyRec, n: number): AnyRec => ({ ...L, walkthrough: Array.from({ length: n }, (_, i) => L.walkthrough[i % L.walkthrough.length]) });
  const budget = (L: AnyRec, n: number) => lessonProblems(fake(L, n)).filter((p: string) => /guide steps/.test(p));

  it('a lesson may run to 12 steps, Lesson 5 to 16, Lesson 20 to 20; one more is refused', () => {
    const L2 = LESSONS[1];
    const L5 = LESSONS[4];
    const L20 = LESSONS[19];
    assert.deepEqual(budget(L2, 12), []);
    assert.equal(budget(L2, 13).length, 1);
    assert.deepEqual(budget(L5, 16), []);
    assert.equal(budget(L5, 17).length, 1);
    assert.deepEqual(budget(L20, 20), []);
    assert.equal(budget(L20, 21).length, 1);
  });

  it('every lesson as it stands meets the lab’s own checker', () => {
    for (const L of LESSONS) assert.deepEqual(lessonProblems(L), [], `Lesson ${L.num}`);
  });
});

describe('LEAD round 3 (seen on screen 2026-12-15): the key strip never says ▼ MORE at END OF THE KEY', () => {
  const STRIP = readFileSync('src/screens/lab/electronics/bench/KeyStripEW.tsx', 'utf8').replace(/\r\n/g, '\n');
  it('the strip tracks whether it has been scrolled to its end, and draws ▼ MORE only before it', () => {
    assert.match(STRIP, /const \[atEnd, setAtEnd\] = useState\(false\)/);
    assert.match(STRIP, /setAtEnd\(n\.contentOffset\.y \+ n\.layoutMeasurement\.height >= n\.contentSize\.height - 1\)/);
    assert.match(STRIP, /\{atEnd \? null : \(\s*<View pointerEvents="none" style=\{styles\.moreTag\}>/);
    assert.match(STRIP, /onContentSizeChange=\{\(\) => setAtEnd\(false\)\}/, 'a key that changes length starts over');
  });
});

describe('LEAD round 4 (walker WK2-D-20-01): Lesson 20 says where the SIGNAL is lost, never where the fault must sit', () => {
  const L20 = readFileSync('src/screens/lab/electronics/data/lesson20.ts', 'utf8').replace(/\r\n/g, '\n');
  const G20 = readFileSync('src/screens/lab/electronics/pages/guides/guide20.ts', 'utf8').replace(/\r\n/g, '\n');
  it('a cause on the far side of C1 still fits the record, so no line places the fault between the two test points', () => {
    assert.ok(L20.includes('the next one along reads 0 V. The signal is lost between those two points.'));
    assert.doesNotMatch(L20, /fault lies between/i);
    assert.doesNotMatch(G20, /fault lies between/i);
  });
});

describe('LEAD round 5 (third walk): the scope names its time base in the dial’s own unit; a leader is never the curve’s colour', () => {
  const rd = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
  it('WK3-A-6-04: Lesson 6 passes "0.2 ms/div" (its TIME / DIV key’s words) to the scope, and the panel uses it', () => {
    const panel = rd('src/screens/lab/electronics/art/panels/ScopePanel.tsx');
    assert.ok(panel.includes('timeBase: timeBaseText ?? timePerDivText(timePerDiv)'));
    assert.ok(rd('src/screens/lab/electronics/benches/lesson06.tsx').includes('timeBaseText={sp.timeBaseText}'));
    const model = rd('src/screens/lab/electronics/benches/lesson06Model.ts');
    assert.equal(model.split('timeBaseText: `${msLabel(tpd)}/div`').length - 1, 2);
  });
  it('WK3-B-8-02: the leader from a curve’s end to its label is drawn in the dim ink', () => {
    const g = rd('src/screens/lab/electronics/art/panels/GraphPanel.tsx');
    assert.ok(g.includes('color={INK.dim} strokeWidth={STROKE.leader * ts}'));
    assert.doesNotMatch(g, /color=\{inkOf\(e\.ink\)\} strokeWidth=\{STROKE\.leader/);
  });
});

describe('LEAD round 5: every name the Electronics lab imports from another lab’s file is still exported there', () => {
  // 2026-12-15: a refactor in the Grounding lab moved CheckCard out of grounding/pages/lessonPartsA.tsx while
  // electronics/pages/lessonParts.tsx still imported it. Nothing failed but the page: it rendered blank ("Element type
  // is invalid … got: undefined"). The node tests do not type-check, so this ratchet reads the sources instead.
  const ROOT = 'src/screens/lab/electronics';
  const rd = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
  const walk = (d: string): string[] => readdirSync(d).flatMap((n) => {
    const p = `${d}/${n}`;
    return statSync(p).isDirectory() ? walk(p) : /\.tsx?$/.test(n) ? [p] : [];
  });
  const resolve = (from: string, spec: string): string | null => {
    const base = path.posix.normalize(`${path.posix.dirname(from)}/${spec}`);
    for (const c of [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`, `${base}/index.tsx`]) {
      if (existsSync(c) && statSync(c).isFile()) return c;
    }
    return null;
  };
  const exportsName = (src: string, name: string): boolean => {
    const n = name.replace(/[$]/g, '\\$');
    if (new RegExp(`export\\s+(?:declare\\s+)?(?:async\\s+)?(?:function\\*?|const|let|var|class|type|interface|enum)\\s+${n}\\b`).test(src)) return true;
    for (const m of src.matchAll(/export\s+(?:type\s+)?\{([^}]*)\}/g)) {
      if (m[1]!.split(',').some((part) => part.trim().replace(/^type\s+/, '').split(/\s+as\s+/).pop()!.trim() === name)) return true;
    }
    return /export\s+\*\s+from/.test(src);
  };
  it('named imports and re-exports that leave src/screens/lab/electronics resolve to a real export', () => {
    const missing: string[] = [];
    let checked = 0;
    for (const file of walk(ROOT)) {
      const src = rd(file);
      for (const m of src.matchAll(/(?:import|export)\s+(?:type\s+)?\{([^}]*)\}\s+from\s+'(\.[^']*)'/g)) {
        const target = resolve(file, m[2]!);
        if (!target || target.startsWith(`${ROOT}/`) || !target.startsWith('src/screens/lab/')) continue;
        const tsrc = rd(target);
        for (const part of m[1]!.split(',')) {
          const name = part.trim().replace(/^type\s+/, '').split(/\s+as\s+/)[0]!.trim();
          if (!name) continue;
          checked += 1;
          if (!exportsName(tsrc, name)) missing.push(`${file} needs ${name} from ${target}`);
        }
      }
    }
    assert.ok(checked > 100, `the scan found only ${checked} cross-lab names: the import pattern no longer matches`);
    assert.deepEqual(missing, []);
  });
});

describe('LEAD (guide-engine check WK5-18): a step that says "look at the drawing just above the card" rings the drawing with the card', () => {
  const rd = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
  it('Lesson 18: every walkthrough step that names "the drawing just above the card" is anchored on that card\'s _block', () => {
    const src = rd('src/screens/lab/electronics/data/lesson18.ts');
    const walk = src.slice(src.indexOf('  walkthrough: ['));
    const steps = [...walk.matchAll(/anchor: '([^']+)',\n\s+do: '([^']+)'/g)];
    assert.equal(steps.length, 8, 'eight steps found');
    for (const [, anchor, doLine] of steps) {
      if (/drawing just above the card/.test(doLine!)) assert.match(anchor!, /^ew\.18\.e18_card_[a-z]+_block$/, doLine);
    }
  });
  it('Lesson 18 keeps each card as its tap target (the house check: a DO that says "pick" lists one)', () => {
    const g = rd('src/screens/lab/electronics/pages/guides/guide18.ts');
    for (const id of ['good', 'bridge', 'little', 'ball', 'lifted', 'setup', 'connectors', 'test']) assert.match(g, new RegExp(`\\['ew\\.18\\.e18_card_${id}'\\]`), id);
  });
  it('the cards page registers the drawing and its card as one WalkAnchor `<card id>_block`', () => {
    const page = rd('src/screens/lab/electronics/pages/CardsLessonPage.tsx');
    assert.match(page, /<WalkAnchor key=\{card\.id\} id=\{ewAnchor\(L\.num, `\$\{card\.id\}_block`\)\}/);
    assert.match(page, /\{drawing\}\s*\{view\}\s*<\/WalkAnchor>/);
  });
});

describe('LEAD (guide pass WK6-A on the committed engine, 2026-12-15): a step whose NOTICE quotes a reading keeps the settings that reading needs', () => {
  const key = (k: { rule: { param: string; eq: unknown } }) => `${k.rule.param}=${String(k.rule.eq)}`;
  it('Lesson 3 LOAD 100 Ω keeps POWER OFF (the NOTICE quotes 0 mA and 0 W; LOAD is locked with POWER ON)', async () => {
    const { GUIDE_03 } = await import(`${EW}pages/guides/guide03.ts`);
    assert.deepEqual((GUIDE_03.finish.steps.load_100.keep ?? []).map(key), ['power=off']);
  });
  it('Lesson 8 DIRTY WIPER keeps WITH POT, WIPER 50 %, LOG, SOURCE LOW and LOAD OPEN (the NOTICE quotes OUT 100 mV at WIPER 50 %)', async () => {
    const { GUIDE_08 } = await import(`${EW}pages/guides/guide08.ts`);
    assert.deepEqual((GUIDE_08.finish.steps.fault_dirty.keep ?? []).map(key).sort(), ['load=open', 'source=low', 'taper=log', 'view=pot', 'wiper=50']);
  });
});

describe('LEAD (guide pass WK6-B, 2026-12-15): the guide never scrolls for the student, so the words say where to look', () => {
  const L18 = LESSONS.find((l: { num: number }) => l.num === 18);
  const L20 = LESSONS.find((l: { num: number }) => l.num === 20);
  it('Lesson 18: every step that names the drawing above the card says to scroll down to its answers (WK6-B-18-01)', () => {
    const named = L18.walkthrough.filter((s: { do: string }) => /the drawing just above the card/.test(s.do));
    assert.equal(named.length, 8);
    for (const s of named) assert.match(s.do, /then scroll down to its answers and pick /, s.id);
  });
  it('Lesson 20: a step done in the dock whose NOTICE speaks of the SERVICE RECORD or the job box says where to scroll (WK6-B-20-01)', () => {
    const dock = L20.walkthrough.filter((s: { do: string; notice: string }) => /^Tap (LOG READING|POWER)/.test(s.do) && /SERVICE RECORD|the record|job box|JOB 1: passed/.test(s.notice));
    assert.deepEqual(dock.map((s: { id: string }) => s.id), ['log_tp4', 'log_tp2', 'log_tp1', 'log_wiper', 'retest_on', 'relog_tp2', 'relog_tp4']);
    for (const s of dock) assert.match(s.notice, /Scroll the page to the (SERVICE RECORD|box under the display)/, s.id);
    for (const s of L20.walkthrough) assert.ok(s.notice.length <= 200, `${s.id} NOTICE ${s.notice.length}`);
  });
});

describe('LEAD (code bug hunt, 2026-12-15): three small faults fixed', () => {
  const src = (p: string) => read(`${EW}${p}`);
  it('BenchStage: a short glass shows ▼ MORE again whenever the drawing\'s content changes size (remount or a taller VIEW)', () => {
    const s = src('bench/BenchStage.tsx');
    assert.match(s, /onContentSizeChange=\{\(\) => onEnd\(false\)\}/);
  });
  it('CasePage: picking the job already on the bench leaves the bench as it is', () => {
    const s = src('pages/CasePage.tsx');
    assert.match(s, /onSelect: \(id\) => \{\n(?:\s*\/\/[^\n]*\n)*\s*if \(id === job\.id\) return;/);
  });
  it('CasePage: the record row\'s spoken label says "Not taken yet" for a reading taken only after the action, never "Logged: not taken"', () => {
    const s = src('pages/CasePage.tsx');
    assert.doesNotMatch(s, /Logged: \$\{p\.before\[e\.id\] \?\? 'not taken'\}/);
    assert.match(s, /\$\{e\.id in p\.before \? `Logged: \$\{p\.before\[e\.id\]\}` : 'Not taken yet'\}/);
  });
});

describe('LEAD (engine owner note, 2026-12-15): a NOTICE about the traces has the drawing among its spots', () => {
  const step = (n: number, id: string) => LESSONS.find((l: { num: number }) => l.num === n).walkthrough.find((s: { id: string }) => s.id === id);
  it('Lesson 14 steps 1, 2, 5, 6 (the traces) and Lesson 13 steps 1, 2 (the drawing prints VC and the current) light the drawing', () => {
    for (const id of ['power_on', 'power_off', 'power_on_inverting', 'input_3v']) assert.ok(step(14, id).anchor.includes('ew.14.drawing'), `14 ${id}`);
    for (const id of ['power_on', 'set_saturation']) assert.ok(step(13, id).anchor.includes('ew.13.drawing'), `13 ${id}`);
  });
  it('Lesson 13 step 3 keeps the strip only: its NOTICE quotes IB 25 µA, which only the strip shows', () => {
    assert.deepEqual(step(13, 'set_bias_middle').anchor, ['ew.13.current', 'ew.13.readouts']);
    assert.match(step(13, 'set_bias_middle').notice, /IB, the base current, reads 25 µA/);
  });
});

describe('Comp B accuracy audit (2026-12-16): F-0013 to F-0016', () => {
  it('F-0013: the tolerance bands follow the 2016 color code (orange 0.05 %, yellow 0.02 %, gray 0.01 %) and decode cleanly', async () => {
    const R = await import(`${EW}engine/resistors.ts`);
    const tol = (id: string) => R.BAND_COLORS.find((c: { id: string }) => c.id === id).tolerancePct;
    assert.deepEqual([tol('orange'), tol('yellow'), tol('gray')], [0.05, 0.02, 0.01]);
    for (const [band, pct] of [['orange', 0.05], ['yellow', 0.02], ['gray', 0.01]] as const) {
      const r = R.decodeFourBand('brown', 'black', 'red', band);
      assert.equal(r.ok, true, band);
      assert.equal(r.tolerancePct, pct, band);
      assert.doesNotMatch(JSON.stringify(r), /NaN|Infinity|undefined/, band);
    }
  });
  it('F-0015: no bare "earth" and no "safety earth" in learner text; "earth ground" or "protective earth" only', () => {
    for (const L of LESSONS) {
      const t = JSON.stringify(L);
      assert.doesNotMatch(t, /safety earth/i, `Lesson ${L.num}`);
      assert.doesNotMatch(t.replace(/protective earth/gi, '').replace(/earth ground/gi, '').replace(/a_earth/g, ''), /\bearth\b/i, `Lesson ${L.num}`);
    }
    for (const c of ['caseA', 'caseB', 'caseC']) {
      const t = read(`${EW}data/${c}.ts`);
      assert.doesNotMatch(t.replace(/protective earth/gi, '').replace(/earth ground/gi, ''), /\bearth\b/i, c);
    }
  });
  it('F-0016: Lesson 15 says the signal shows up as a difference between the two wires, never that being opposite is what makes it survive', () => {
    const t = JSON.stringify(LESSONS.find((l: { num: number }) => l.num === 15));
    assert.doesNotMatch(t, /The signal is opposite on the two wires|A signal that is opposite on the two wires/);
    assert.equal((t.match(/shows up as a difference between the two wires \(here one wire carries it upside down\)/g) ?? []).length, 3);
  });
  it('F-0014: Case A never judges a joint by brightness (Lesson 18: dull lead-free joints can be sound)', () => {
    const t = read(`${EW}data/caseA.ts`);
    assert.doesNotMatch(t, /bright and solid/);
    assert.match(t, /check that the solder has flowed onto each wire and its cup/);
  });
});

describe('Bug hunt 2 (2026-12-16): the "First, …" lines come in an order the learner can follow', () => {
  it('no guide step keeps POWER ON ahead of a setting that only changes with POWER OFF', async () => {
    const dir = fileURLToPath(new URL(`${EW}pages/guides/`, import.meta.url));
    let checked = 0;
    for (const f of readdirSync(dir).filter((x) => /^guide\d\d\.ts$/.test(x))) {
      const mod = await import(`${EW}pages/guides/${f}`);
      for (const g of Object.values(mod) as Record<string, unknown>[]) {
        const steps = (g as { finish?: { steps?: Record<string, { keep?: unknown[]; requires?: unknown[] }> } })?.finish?.steps;
        if (!steps) continue;
        for (const [id, s] of Object.entries(steps)) {
          const list = [...(s.keep ?? []), ...(s.requires ?? [])] as { rule?: { param?: string; eq?: unknown }; hint?: string; restore?: string }[];
          const on = list.findIndex((k) => k.rule?.param === 'power' && k.rule?.eq === 'on');
          if (on < 0) continue;
          checked++;
          const after = list.slice(on + 1).filter((k) => /POWER OFF/.test(k.hint ?? k.restore ?? ''));
          assert.deepEqual(after.map((k) => k.hint ?? k.restore), [], `${f} ${id}: POWER ON is asked before these`);
        }
      }
    }
    assert.ok(checked >= 20, `${checked} steps keep POWER ON`);
  });
});

describe('Bug hunt 2 (2026-12-16): the guide changes a control only where the dock would', () => {
  it('BenchLessonPage gives the guide setters that check the lock against the current values', () => {
    const page = read(`${EW}pages/BenchLessonPage.tsx`);
    const guided = /const guidedChange = useCallback\(\s*\(c: DockControl, value: string \| number\) => \{\s*setV\(\(cur\) => \{\s*if \(lockReason\(c, cur\)\) return cur;/.exec(page);
    assert.ok(guided, 'guidedChange refuses a locked control, reading the values at the moment of the change');
    const setters = page.slice(page.indexOf('const walkSetters'), page.indexOf('}, [bench, guidedChange]);'));
    assert.ok(setters.length > 0, 'walkSetters depends on guidedChange');
    assert.equal((setters.match(/guidedChange\(c, /g) ?? []).length, 3, 'keys, steps and slider setters all go through guidedChange');
    assert.doesNotMatch(setters, /\bchange\(c\.id/, 'no guide setter calls the dock’s change directly');
  });
});

describe('Bug hunt 2 (2026-12-16): a step that changes the circuit asks for POWER OFF', () => {
  it('every guide step whose own control is a circuit control keeps POWER OFF, so the card leads with it and Show me sets it', async () => {
    const nn = (n: number) => String(n).padStart(2, '0');
    let checked = 0;
    for (let n = 1; n <= 19; n++) {
      const modelFile = fileURLToPath(new URL(`${EW}benches/lesson${nn(n)}Model.ts`, import.meta.url));
      if (!existsSync(modelFile)) continue;
      const M = await import(`${EW}benches/lesson${nn(n)}Model.ts`);
      const controls = (Object.entries(M).find(([k]) => /^CONTROLS_/.test(k))?.[1] ?? []) as { id: string; circuit?: boolean }[];
      if (!controls.some((c) => c.id === 'power')) continue;
      const G = Object.values(await import(`${EW}pages/guides/guide${nn(n)}.ts`)).find((g: any) => g?.finish?.steps) as any;
      const L = Object.values(await import(`${EW}data/lesson${nn(n)}.ts`)).find((l: any) => l?.walkthrough) as any;
      for (const ls of L.walkthrough) {
        const c = controls.find((x) => x.id === ls.target?.control);
        if (!c?.circuit) continue;
        checked++;
        const s = G.finish.steps[ls.id] ?? {};
        const asks = [...(s.keep ?? []), ...(s.requires ?? [])].map((k: any) => k.rule);
        assert.ok(asks.some((r: any) => r?.param === 'power' && r?.eq === 'off'), `Lesson ${n} ${ls.id}: changes ${c.id}, a circuit control, with no POWER OFF kept`);
      }
    }
    assert.ok(checked >= 20, `${checked} circuit steps checked`);
  });
});

// ── HOLD 9, owner 2026-12-16: "Remember the bench" ───────────────────────────
// Leaving a lesson and coming back showed a fresh bench and every YOUR TASK line "not done" while CONTENTS
// still showed the lesson done. A page now comes back as it was left, for this session and this person only.
describe('HOLD 9: a lesson you come back to is as you left it', () => {
  it('the memory keeps a page value, drops it on START OVER, and drops it when the person changes', async () => {
    const mem = await import(`${EW}pages/pageMemory.ts`);
    const carry = await import('../src/features/lab/sessionCarry.ts');
    mem.setEwMemory('L4', 'bench', { power: 'off', load: '1k' });
    assert.deepEqual(mem.peekEwMemory('L4', 'bench'), { power: 'off', load: '1k' });
    mem.setEwMemory('', 'bench', { power: 'on' });
    assert.equal(mem.peekEwMemory('', 'bench'), undefined, 'an empty scope remembers nothing');
    mem.clearEwMemory();
    assert.equal(mem.peekEwMemory('L4', 'bench'), undefined, 'START OVER starts every page fresh');
    mem.setEwMemory('L4', 'bench', { power: 'off' });
    carry.restartGuestSession();
    assert.equal(mem.peekEwMemory('L4', 'bench'), undefined, 'a fresh Guest Mode (or a sign-out, an account change) drops the last person\'s bench');
  });

  it('the bench, the YOUR TASK lines, the cards, the case jobs and the quick checks all use the memory', () => {
    const bench = read(`${EW}pages/BenchLessonPage.tsx`);
    assert.match(bench, /useEwMemory<BenchValues>\(scope, 'bench', bench\.start\)/);
    assert.match(bench, /useEwMemory<ReadonlySet<string>>\(scope, 'seen'/);
    assert.match(bench, /useChecks\(L\.checks, ctx, workDone, scope\)/);
    const cards = read(`${EW}pages/CardsLessonPage.tsx`);
    assert.match(cards, /useEwMemory<Record<string, string\[\]>>\(scope, 'cards', \{\}\)/);
    assert.match(cards, /useChecks\(L\.checks, ctx, cardsRight, scope\)/);
    assert.doesNotMatch(cards, /useAnswers\(\)/, 'the shared useAnswers forgets on leaving');
    const kase = read(`${EW}pages/CasePage.tsx`);
    for (const name of ['job', 'bench', 'jobs', 'lastLog', 'checks']) assert.match(kase, new RegExp(`useEwMemory[^(]*\\(scope, '${name}'`), name);
    const parts = read(`${EW}pages/lessonParts.tsx`);
    assert.match(parts, /useEwMemory<Record<string, string\[\]>>\(scope, 'checks', \{\}\)/);
    for (const f of ['BenchLessonPage.tsx', 'CardsLessonPage.tsx', 'CasePage.tsx', 'lessonParts.tsx']) {
      assert.doesNotMatch(read(`${EW}pages/${f}`), /useState<(BenchValues|Record<string, string\[\]>|Readonly<Record<string, JobProgress>>)>/, `${f}: page work in plain useState is lost on leaving`);
    }
  });

  it('START OVER clears the memory (or a finished page would credit itself again on its next visit)', () => {
    const screen = read(`${EW}ElectronicsWorkbenchLabScreen.tsx`);
    assert.match(screen, /onStartOver=\{clearEwMemory\}/);
  });

  it('nothing is written to the device: the memory is a module map tied to the session ledger', () => {
    const src = read(`${EW}pages/pageMemory.ts`);
    assert.match(src, /sessionCarryEpoch/);
    assert.doesNotMatch(src, /createLocalStore|AsyncStorage|SecureStore|sqlite/i);
  });
});
