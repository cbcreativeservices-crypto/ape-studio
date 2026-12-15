/**
 * Electronics Workbench Lab: Lesson 20's service bench, PASS 2 (group E2, builder BENCH-E2, 2026-12-14): the drawing
 * half and the guide.
 *   src/screens/lab/electronics/benches/case20Layout.ts  the unit as a kit schematic Sheet (sheet20)
 *   src/screens/lab/electronics/benches/case20Model.ts   Scene20.sheet and the instrument panel's content
 *   src/screens/lab/electronics/benches/case20.tsx       CASE_BENCH_20 (React: read here as source only)
 *   src/screens/lab/electronics/pages/guides/guide20.ts  GUIDE_20 (map, finish, "explain this screen")
 *
 * Pins:
 *   1. the sheet: sheetProblems empty and labelClashes empty at PG.NARROW_PANEL_W (a 360 dp phone) and PG.PHONE_PANEL_W
 *      (a 375 dp phone) wide, at every height from SHEET_MIN_H to 300 (text scale 1), and at 800 × 500 (text scale 1.6),
 *      for EVERY job × tool × probes × power × repaired; the drawing's nets are the engine's (each probe touches the
 *      net the model says it does); the same unit on every job;
 *   2. the instrument panel: labelClashes of ScopePanel's / MeterPanel's own layout with THIS content at both phone
 *      widths, every height from its least height to 300; every bezel value and sub line whole in its cell at both
 *      (EW width ruling, lead 2026-12-15);
 *   3. case20.tsx: no Math, no engine import, no number formatting, two panels, one KEY cell per figure.key line;
 *   4. the guide: guideProblems empty, every anchor a real spot of the right kind, every rule a value the page reports,
 *      every on-screen name on the page, the screen guide's shape and its numbers;
 *   5. the guide WALKED in node both ways (rule 69): from START each step's finished done rule turns true exactly
 *      when its DO is done and its NOTICE's numbers are on the readouts; with a kept setting left wrong, the step
 *      never counts and its hint is due (the kept rule is false).
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join } from 'node:path';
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
const ROOT = process.cwd();
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const EW = '../src/screens/lab/electronics/';
const DIR = 'src/screens/lab/electronics';
const M = await import(`${EW}benches/case20Model.ts`);
const LY = await import(`${EW}benches/case20Layout.ts`);
const F = await import(`${EW}pages/caseFlow.ts`);
const S = await import(`${EW}art/schematic/sheet.ts`);
const SG = await import(`${EW}art/schematic/geometry.ts`);
const PG = await import(`${EW}art/panels/geometry.ts`);
const { CASE_20, STOP_CHOICE_ID } = await import(`${EW}data/case20.ts`);
const { CASE_PART_ACTIONS } = await import(`${EW}data/caseParts.ts`);
const { LESSON_20 } = await import(`${EW}data/lesson20.ts`);
const { GUIDE_20 } = await import(`${EW}pages/guides/guide20.ts`);
const { buildEwWalk } = await import(`${EW}pages/ewWalk.ts`);
const { EW_END_NEXT, EW_FREE_PLAY } = await import(`${EW}pages/electronicsGuides.ts`);
const { finishGuide, unknownFinishIds } = await import('../src/screens/lab/kit/guideFinish.ts');
const { leafHolds, ruleLeaves } = await import('../src/features/lab/walkthrough/evaluate.ts');
const { TAP_WORDS } = await import('../src/features/lab/walkthrough/tapTargets.ts');
const { SCREEN_GUIDE_BUDGET, SCREEN_GUIDE_SECTIONS } = await import('../src/features/lab/screenGuide/types.ts');
const { guideProblems, quotedNames, capsNames } = await import('./support/guideChecks.ts');
const { lessonProblems, caseProblems } = await import('./support/electronicsLessonChecks.ts');

type AnyRec = Record<string, any>;
type V = Record<string, string | number>;

const JOB = (id: string) => CASE_20.jobs.find((j: AnyRec) => j.id === id)!;
const control = (id: string) => M.CONTROLS_20.find((c: AnyRec) => c.id === id)!;
const optionIds = (id: string): string[] => control(id).options.map((o: AnyRec) => o.id);
function allSettings(): V[] {
  const out: V[] = [];
  for (const tool of optionIds('tool')) for (const probes of optionIds('probes')) for (const power of optionIds('power')) out.push({ tool, probes, power });
  return out;
}
const JOBS: string[] = CASE_20.jobs.map((j: AnyRec) => j.id);
/** The two real panel widths (art/panels/geometry.ts; never retyped here). */
const PHONE_WS: number[] = [PG.NARROW_PANEL_W, PG.PHONE_PANEL_W];
/** case20.tsx's own least heights (read from its source: the .tsx cannot load in node). */
const TSX = read(`${DIR}/benches/case20.tsx`);
const SHEET_MIN_H = Number(/export const SHEET_MIN_H = (\d+);/.exec(TSX)![1]);
const SCOPE_MIN_H = Number(/export const SCOPE_MIN_H = (\d+);/.exec(TSX)![1]);
const METER_MIN_H = Number(/export const METER_MIN_H = (\d+);/.exec(TSX)![1]);
/** Every height a panel can be given on a phone: its least height up to 300, in 5 dp steps, plus 255 (the drawing's
 *  share of a tall phone's 365 dp glass). */
const heightsFrom = (minH: number): number[] => [...new Set([...Array.from({ length: Math.floor((300 - minH) / 5) + 1 }, (_, i) => minH + 5 * i), 255])];
const SIZES: [number, number, number][] = [
  ...PHONE_WS.flatMap((w) => heightsFrom(SHEET_MIN_H).map((h): [number, number, number] => [w, h, 1])),
  [800, 500, 1.6],
];

/* ── CasePage's locks and order of work (pages/CasePage.tsx), as in the pass-1 test ───────────────────────────── */

class Page {
  jobId: string = CASE_20.jobs[0].id;
  v: V = { ...M.START_20 };
  all: Record<string, AnyRec> = {};
  actionRefusal: string | null = null;
  lastLog = '';
  picks = 0;
  get job(): AnyRec {
    return JOB(this.jobId);
  }
  get p(): AnyRec {
    return this.all[this.jobId] ?? F.EMPTY_JOB;
  }
  set p(next: AnyRec) {
    this.all = { ...this.all, [this.jobId]: next };
  }
  get stage(): string {
    return F.jobStage(CASE_20, this.job, this.p, STOP_CHOICE_ID);
  }
  get powered(): boolean {
    return this.v.power === 'on';
  }
  view(): AnyRec {
    return M.model20(this.v, this.jobId, this.p.repaired);
  }
  lock(id: string): string | null {
    if (this.stage === 'hazard') return 'hazard first';
    if (this.job.stopWork) return 'job ended';
    const c: AnyRec = control(id);
    if (c.circuit && this.powered) return 'power';
    return c.lockedWhen?.(this.v) ?? null;
  }
  change(id: string, value: string | number): boolean {
    if (this.lock(id)) return false;
    this.actionRefusal = null;
    this.picks++;
    this.v = M.settle20({ ...this.v, [id]: value }, id);
    return true;
  }
  setJob(id: string): boolean {
    if (this.powered) return false;
    this.jobId = id;
    this.v = { ...M.START_20 };
    this.actionRefusal = null;
    this.lastLog = '';
    this.picks++;
    return true;
  }
  logWhy(): string | null {
    const r = this.view().reading;
    if (this.stage === 'hazard') return 'hazard first';
    if (this.job.stopWork) return 'job ended';
    if (r.refusal) return r.refusal;
    if (r.evidenceId == null) return 'not a record reading';
    return null;
  }
  log(): string | null {
    if (this.logWhy()) return null;
    const r = this.view().reading;
    this.p = F.logReading(CASE_20, this.job, this.p, STOP_CHOICE_ID, r.evidenceId, r.display);
    this.lastLog = r.evidenceId;
    this.picks++;
    return r.evidenceId;
  }
  hazard(choice: string): void {
    this.p = F.pickHazard(this.p, choice);
  }
  /** The DIAGNOSIS card's pick, as CasePage makes it (FX7: the guide walks JOB 1 to passed). */
  dx(choice: string): void {
    this.p = F.pickDiagnosis(CASE_20, this.job, this.p, STOP_CHOICE_ID, choice);
  }
  /** The ACTION card's pick, as CasePage makes it: a part change is refused while POWER is ON. */
  act(choice: string): void {
    const r = F.pickAction(CASE_20, this.job, this.p, STOP_CHOICE_ID, choice, this.powered, CASE_PART_ACTIONS.l20_troubleshooting);
    this.actionRefusal = r.refusal;
    this.p = r.progress;
  }
  states(): string[] {
    return M.lessonStates20({ stage: this.stage as any, job: this.job, v: this.v, reading: this.view().reading, repaired: this.p.repaired, actionRefused: !!this.actionRefusal });
  }
  reported(): AnyRec {
    // `track` mirrors CasePage: 'moved' only when TOOL is METER Ω and PROBES has left POT TRACK.
    const track = this.v.tool === 'meter_ohms' && this.v.probes !== 'pot_track' ? 'moved' : 'shown';
    return { ...this.v, job: this.jobId, log: this.lastLog, state: this.states()[0] ?? '', stage: this.stage, picks: this.picks, track };
  }
}

/* ── 1. the sheet ─────────────────────────────────────────────────────────────────────────────────────────────── */

/** The drawn net under a grid point: the conducting wire whose path touches it (a probe always sits on one). */
function netAt(sheet: AnyRec, at: AnyRec): string | null {
  const w = sheet.wires.find((x: AnyRec) => S.onPath(at, x.pts));
  return w ? w.net : null;
}

describe('1. the unit’s schematic (case20Layout.ts sheet20 through model20)', () => {
  it('sheetProblems is empty and no word clashes, at 338 and 353 wide from SHEET_MIN_H to 300 tall and at 800 × 500 (ts 1.6), on every view', () => {
    let views = 0;
    const seen = new Set<string>();
    for (const job of JOBS) for (const v of allSettings()) for (const repaired of [false, true]) {
      const sheet = M.model20(v, job, repaired).scene.sheet;
      const key = JSON.stringify(sheet);
      if (seen.has(key)) continue;
      seen.add(key);
      views++;
      const tag = `${job} ${JSON.stringify(v)} ${repaired}`;
      assert.deepEqual(S.sheetProblems(sheet), [], tag);
      for (const [w, h, ts] of SIZES) assert.deepEqual(SG.labelClashes(SG.layoutSheet(sheet, w, h, ts)), [], `${tag} at ${w} × ${h}, ts ${ts}`);
    }
    // POWER (2) × probes (none, 4 scope, 3 meter) × scorch (2) = 32 different drawings, every one checked.
    assert.equal(views, 32);
  });

  it('the drawing’s nets are the engine’s: each test point and each probe sits on the net the model names', () => {
    const sheet = M.model20(M.START_20, 'job_1', false).scene.sheet;
    const nets = S.netsOf(sheet);
    for (const [tp, net] of Object.entries(M.model20(M.START_20, 'job_1', false).scene.testPoints)) assert.equal(nets[tp].p, net, tp);
    for (const job of JOBS) for (const v of allSettings()) {
      const sc = M.model20(v, job, false).scene;
      const probes = sc.sheet.probes ?? [];
      if (!sc.probes.placed) {
        assert.deepEqual(probes, [], 'parked leads are not drawn');
        continue;
      }
      const by = Object.fromEntries(probes.map((p: AnyRec) => [p.lead, netAt(sc.sheet, p.at)]));
      if (sc.tool === 'scope') assert.deepEqual(by, { scope: sc.probes.tip, clip: sc.probes.clip });
      else assert.deepEqual(by, { red: sc.probes.red, black: sc.probes.black });
    }
  });

  it('the same unit on every job: parts, names and wires never change; POWER greys GEN and U1; JOB 3 adds INLET’s heat mark and its words', () => {
    const strip = (s: AnyRec) => ({ ...s, parts: s.parts.map((p: AnyRec) => ({ ...p, look: undefined })), tags: [], probes: [] });
    const base = strip(M.model20(M.START_20, 'job_1', false).scene.sheet);
    for (const job of JOBS) for (const v of allSettings()) for (const repaired of [false, true]) {
      const sh = M.model20(v, job, repaired).scene.sheet;
      assert.deepEqual(strip(sh), base);
      const look = (id: string) => sh.parts.find((p: AnyRec) => p.id === id).look;
      const off = v.power === 'off' ? 'off' : undefined;
      assert.deepEqual([look('gen'), look('u1')], [off, off]);
      assert.equal(look('inlet'), JOB(job).stopWork ? 'over' : undefined);
      assert.deepEqual(sh.parts.filter((p: AnyRec) => !['gen', 'u1', 'inlet'].includes(p.id)).map((p: AnyRec) => p.look ?? null), sh.parts.filter((p: AnyRec) => !['gen', 'u1', 'inlet'].includes(p.id)).map(() => null));
      assert.deepEqual(sh.tags.map((t: AnyRec) => t.text), JOB(job).stopWork ? [LY.SCORCH_WORDS] : []);
    }
    assert.deepEqual(
      base.parts.map((p: AnyRec) => p.name ?? p.kind),
      ['GEN', 'TP1', 'RV1', 'TP2', 'C1', 'R1', 'TP3', 'U1', 'INLET', 'TP4', 'OUT', 'reference'],
    );
  });

  it('the KEY: one line per mark, and the lines that come and go follow the drawing', () => {
    assert.equal(CASE_20.figure.key.length, 12);
    for (const job of JOBS) for (const v of allSettings()) {
      const m = M.model20(v, job, false);
      const sh = m.scene.sheet;
      const leads = new Set((sh.probes ?? []).map((p: AnyRec) => p.lead));
      const want = CASE_20.figure.key.map((line: string) =>
        line.startsWith(M.KEY_SCOPE_LEADS) ? leads.has('scope') && leads.has('clip') : line.startsWith(M.KEY_METER_LEADS) ? leads.has('red') && leads.has('black') : line.startsWith(M.KEY_HEAT) ? sh.parts.some((p: AnyRec) => p.look === 'over') : true,
      );
      assert.deepEqual(m.keyHere, want, `${job} ${JSON.stringify(v)}`);
    }
  });
});

/* ── 2. the instrument panel ─────────────────────────────────────────────────────────────────────────────────── */

function scopeOpts(s: AnyRec): AnyRec {
  const e = PG.traceExtent(s.samples, s.voltsPerDiv, s.zeroDiv);
  return {
    traces: [{ label: s.label, scale: PG.voltsPerDivText(s.voltsPerDiv), zeroDiv: s.zeroDiv, endDiv: e.endDiv, offTop: e.offTop, offBottom: e.offBottom, ink: 'a' }],
    timeBase: PG.timePerDivText(s.timePerDiv),
    note: s.note,
    trigger: s.trigger,
  };
}

describe('2. the instrument panel and the bezel with this bench’s own content, at 338 and 353 wide', () => {
  it('ScopePanel and MeterPanel: no word clashes from their least height to 300, for every job × setting × repaired', () => {
    const seen = new Set<string>();
    for (const job of [...JOBS, 'no_such_job']) for (const v of allSettings()) for (const repaired of [false, true]) {
      const ins = M.model20(v, job, repaired).scene.instrument;
      const key = JSON.stringify({ ...ins, xDiv: 0, yDiv: 0 });
      if (seen.has(key)) continue;
      seen.add(key);
      for (const W of PHONE_WS) for (const h of heightsFrom(ins.kind === 'scope' ? SCOPE_MIN_H : METER_MIN_H)) {
        if (ins.kind === 'scope') {
          const L = PG.scopeLayout(W, h, 1, scopeOpts(ins));
          assert.deepEqual(PG.labelClashes(L), [], `${key} at ${W} × ${h}`);
          assert.ok(L.divH >= PG.SCOPE.MIN_DIV);
          const e = PG.traceExtent(ins.samples, ins.voltsPerDiv, ins.zeroDiv);
          assert.ok(!e.offTop && !e.offBottom, 'the trace stays on the screen');
        } else {
          const L = PG.meterLayout(W, h, 1, { display: ins.display, sub: ins.sub, refused: ins.refused, redJack: ins.redJack, mode: ins.mode });
          assert.deepEqual(PG.labelClashes(L), [], `${key} at ${W} × ${h}`);
        }
      }
    }
  });

  it('the least heights are TRUE: one dp less clashes for some view at 338 wide (sheet, scope, meter)', () => {
    const scenes = JOBS.flatMap((job) => allSettings().map((v) => M.model20(v, job, false).scene));
    const sheetOk = (h: number) => scenes.every((s: AnyRec) => SG.labelClashes(SG.layoutSheet(s.sheet, PG.NARROW_PANEL_W, h, 1)).length === 0);
    const scopeOk = (h: number) =>
      scenes.filter((s: AnyRec) => s.instrument.kind === 'scope').every((s: AnyRec) => {
        const L = PG.scopeLayout(PG.NARROW_PANEL_W, h, 1, scopeOpts(s.instrument));
        return PG.labelClashes(L).length === 0 && L.divH >= PG.SCOPE.MIN_DIV;
      });
    const meterOk = (h: number) =>
      scenes.filter((s: AnyRec) => s.instrument.kind === 'meter').every((s: AnyRec) => {
        const i = s.instrument;
        return PG.labelClashes(PG.meterLayout(PG.NARROW_PANEL_W, h, 1, { display: i.display, sub: i.sub, refused: i.refused, redJack: i.redJack, mode: i.mode })).length === 0;
      });
    for (const [name, ok, minH] of [['sheet', sheetOk, SHEET_MIN_H], ['scope', scopeOk, SCOPE_MIN_H], ['meter', meterOk, METER_MIN_H]] as const) {
      assert.ok(ok(minH), `${name} fits at ${minH}`);
      assert.equal(ok(minH - 1), false, `${name}: ${minH - 1} also fits, so ${minH} is not the least height`);
    }
  });

  /** BezelReadouts' own measure (rack/BezelReadouts.tsx): Share Tech Mono at 0.6 em, the value at 13.5 pt and the
   *  sub line at 11 pt, in a cell 16 px of padding and 1 px of border narrower than its share of a strip 19 px
   *  narrower than the panel (Bench A's measure: 338 gives 319, five cells about 64 each). Whole at its own size,
   *  1.2 px to spare: the cell never has to drop the value's size or crop it. */
  it('every bezel value and sub line the model can show fits whole in its cell at 338 and 353 wide', () => {
    const fitsCell = (text: string, size: number, cellW: number) => [...text].length * size * 0.6 <= cellW - 17 - 1.2;
    const all = new Set<string>();
    for (const W of PHONE_WS) for (const job of [...JOBS, 'no_such_job']) for (const v of allSettings()) for (const repaired of [false, true]) {
      const bz = M.model20(v, job, repaired).bezel;
      assert.equal(bz.length, 3);
      const total = bz.reduce((a: number, b: AnyRec) => a + (b.flex ?? 1), 0);
      for (const b of bz) {
        const cellW = ((W - 19) * (b.flex ?? 1)) / total;
        all.add(b.v);
        assert.ok(fitsCell(b.v, 13.5, cellW), `${b.k} "${b.v}" in ${cellW.toFixed(1)} px at ${W}`);
        if (b.sub) assert.ok(fitsCell(b.sub, 11, cellW), `${b.k} sub "${b.sub}" in ${cellW.toFixed(1)} px at ${W}`);
      }
    }
    assert.ok(all.has('WIPER TO TRACK') && all.has('498.8 mV'), 'the widest values were among those checked');
    assert.equal(M.model20(M.START_20, 'job_1', false).bezel[0].flex, M.PROBES_FLEX);
  });

  it('the panel says what the bezel says: the scope trace is the engine’s, the meter shows the reading or REFUSED', () => {
    for (const job of JOBS) for (const v of allSettings()) {
      const m = M.model20(v, job, false);
      const ins = m.scene.instrument;
      assert.equal(ins.display, m.bezel[1].v);
      if (ins.kind === 'scope') {
        assert.equal(ins.samples.length, 200);
        if (!ins.flat) {
          assert.deepEqual(ins.samples, ins.yDiv.map((y: number) => y * ins.voltsPerDiv));
          assert.equal(ins.trigger.armed, true);
        } else assert.ok(ins.samples.every((x: number) => x === 0));
        assert.equal(ins.label, m.scene.probes.placed ? `CH1 ${m.scene.probes.label}` : 'CH1');
      } else {
        assert.equal(ins.refused, !!m.reading.refusal);
        assert.ok(ins.sub.length <= 13, ins.sub);
      }
    }
  });
});

/* ── 3. case20.tsx: draws only ───────────────────────────────────────────────────────────────────────────────── */

describe('3. benches/case20.tsx', () => {
  const src = read(`${DIR}/benches/case20.tsx`);
  const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  it('RATCHET: no Math, no engine import, no number formatting', () => {
    assert.doesNotMatch(code, /\bMath\./);
    assert.doesNotMatch(code, /from '\.\.\/engine\//);
    assert.doesNotMatch(code, /\bfmt[A-Z]\w*\(|toFixed|toPrecision|toLocaleString|\bsig\(/);
  });
  it('two panels (the sheet and one instrument), the drawing anchored ew.20.drawing, a KEY cell per figure.key line', () => {
    assert.equal((code.match(/keySwatch\('/g) ?? []).length, CASE_20.figure.key.length);
    assert.match(code, /id: 'drawing'/);
    assert.match(code, /anchor: DRAWING_ANCHOR/);
    assert.deepEqual(M.ANCHORS_20, ['drawing']);
    assert.equal((code.match(/\bid: '(drawing|scope|meter)'/g) ?? []).length, 3, 'drawing + scope OR meter');
    for (const W of PHONE_WS) for (const job of JOBS) for (const v of allSettings()) assert.deepEqual(SG.labelClashes(SG.layoutSheet(M.model20(v, job, false).scene.sheet, W, SHEET_MIN_H, 1)), []);
    assert.match(code, /CASE_BENCH_20: CaseBench/);
    assert.match(code, /view: \(v, jobId, repaired\) => \{\n\s+const m = model20\(v, jobId, repaired\);\n\s+return \{ bezel: m\.bezel, summary: m\.summary, reading: m\.reading, keyHere: m\.keyHere, panels: panels20\(m\.scene\) \};/);
  });
});

/* ── 4. the guide ────────────────────────────────────────────────────────────────────────────────────────────── */

const BARE = buildEwWalk(LESSON_20, GUIDE_20.map);
const WALK = finishGuide(BARE, GUIDE_20.finish);
// CASE_20.controls is the page's whole dock: JOB, the bench's own three, LOG READING.
const DOCK_IDS: string[] = CASE_20.controls.map((c: AnyRec) => c.id);
const LABELS: string[] = CASE_20.controls.map((c: AnyRec) => c.label);
const REPORTED = new Set(['job', 'log', 'state', 'stage', 'picks', 'track', ...M.CONTROLS_20.map((c: AnyRec) => c.id)]);
const list = (a: unknown): string[] => (a == null ? [] : Array.isArray(a) ? (a as string[]) : [a as string]);
const holds = (rule: AnyRec, s: AnyRec): boolean => ('all' in rule ? rule.all.every((r: AnyRec) => holds(r, s)) : leafHolds(rule, s));
const stepOf = (id: string): AnyRec => WALK.steps.find((s: AnyRec) => s.id === `ew.20.${id}`)!;

describe('4. GUIDE_20', () => {
  it('the lead’s checks pass: lessonProblems, caseProblems, guideProblems, unknownFinishIds', () => {
    assert.deepEqual(lessonProblems(LESSON_20), []);
    assert.deepEqual(caseProblems(CASE_20), []);
    assert.deepEqual(unknownFinishIds(BARE, GUIDE_20.finish), []);
    assert.deepEqual(guideProblems(BARE, WALK, GUIDE_20.finish, { labels: LABELS, endNext: EW_END_NEXT }), []);
    assert.equal(WALK.endNext, EW_END_NEXT);
    assert.equal(WALK.freePlay, EW_FREE_PLAY);
    assert.equal(GUIDE_20.num, 20);
  });

  it('the map lists exactly the dock, every tour card has an on-screen style title, every tap word has a target', () => {
    assert.deepEqual(DOCK_IDS, ['job', 'tool', 'probes', 'power', 'log']);
    assert.deepEqual(Object.keys(GUIDE_20.map.dock).sort(), [...DOCK_IDS].sort());
    assert.deepEqual(GUIDE_20.map.dock, { job: 'keys', tool: 'keys', probes: 'steps', power: 'keys', log: 'action' });
    for (const t of LESSON_20.tour) assert.match(GUIDE_20.map.titles[t.id], /^[A-Z0-9][A-Z0-9 ,.()&/’-]+$/, t.id);
    for (const c of WALK.tour) if (TAP_WORDS.test(c.line)) assert.ok(c.tapTargets?.length, `tour ${c.id}`);
    for (const s of WALK.steps) if (TAP_WORDS.test(s.do)) assert.ok(s.tapTargets?.length, `step ${s.id}`);
  });

  it('every spot the guide points at is a dock control of the right kind, the readouts, or a spot the page or bench registers', () => {
    const local = new Set([...M.ANCHORS_20, ...M.PAGE_ANCHORS_20, 'key', 'task', 'checks']);
    const all = [
      ...WALK.tour.flatMap((c: AnyRec) => [...list(c.anchor), ...list(c.tapTargets), ...list(c.introduces)]),
      ...WALK.steps.flatMap((s: AnyRec) => [...list(s.anchor), ...list(s.noticeAnchor), ...list(s.tapTargets), ...(s.requires ?? []).flatMap((r: AnyRec) => list(r.tap))]),
      ...list(WALK.introduces),
    ];
    for (const a of new Set(all)) {
      if (a === 'readouts') continue;
      const rack = /^(key|lane):(.+)$/.exec(a);
      if (rack) {
        const kind = (GUIDE_20.map.dock as AnyRec)[rack[2]];
        assert.ok(kind, `${a}: a dock control`);
        assert.equal(rack[1], kind === 'steps' || kind === 'slider' ? 'lane' : 'key', a);
        continue;
      }
      const m = /^ew\.20\.(.+)$/.exec(a);
      assert.ok(m && local.has(m[1]), `${a}: a spot the page registers`);
    }
  });

  it('every value a step counts, keeps or needs is one the page reports', () => {
    const rules = WALK.steps.flatMap((s: AnyRec) => [...(s.done ? [s.done] : []), ...(s.keep ?? []).map((k: AnyRec) => k.rule), ...(s.requires ?? []).map((r: AnyRec) => r.rule)]);
    for (const leaf of rules.flatMap((r: AnyRec) => ruleLeaves(r))) {
      const name = 'param' in leaf ? leaf.param : leaf.state;
      assert.ok(REPORTED.has(name), name);
      if (name === 'state') assert.ok(LESSON_20.interaction.states.some((x: AnyRec) => x.id === leaf.eq), leaf.eq);
      else if (name === 'job') assert.ok(JOBS.includes(leaf.eq));
      else if (name === 'log') assert.ok(CASE_20.evidence.some((e: AnyRec) => e.id === leaf.eq));
      else if (name === 'track') assert.ok(['shown', 'moved'].includes(leaf.eq));
      else assert.ok(optionIds(name).includes(leaf.eq), `${name} = ${leaf.eq}`);
    }
  });

  it('every on-screen name a step uses is on the page (the lead’s section-5 check, run for Lesson 20 now)', () => {
    const filesIn = (dir: string): string[] =>
      readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? filesIn(`${dir}/${e.name}`) : /\.tsx?$/.test(e.name) ? [`${dir}/${e.name}`] : []));
    const withoutGuide = (data: string) => data.replace(/\n  tour: \[[\s\S]*?\n  \],/, '').replace(/\n  walkthrough: \[[\s\S]*?\n  \],/, '');
    const LAB = [...filesIn(DIR), 'src/screens/lab/kit/PagedLab.tsx', 'src/screens/lab/grounding/pages/lessonPartsA.tsx']
      .filter((f) => !/data\/lesson\d\d\.ts$/.test(f) && !/pages\/guides\//.test(f) && !/electronicsGuides\.ts$/.test(f) && !/electronics\/dev\//.test(f))
      .map(read)
      .join('\n');
    const src = `${withoutGuide(read(`${DIR}/data/lesson20.ts`))}\n${LAB}`;
    for (const q of quotedNames(WALK)) assert.ok(src.includes(q), `“${q}” is not on the page`);
    for (const c of capsNames(WALK)) assert.ok(src.includes(c), `${c} is not on the page`);
    // The record line the last NOTICE quotes is the case's own evidence label.
    assert.ok(CASE_20.evidence.some((e: AnyRec) => stepOf('log_wiper').notice.includes(`“${e.label}”`)));
  });

  it('the guide ends with a logged reading that passes JOB 1, so every WHY is true of the walk (lead’s ruling 1; FX7 CG-4-002)', () => {
    const last = WALK.steps.at(-1)!;
    assert.equal(last.id, 'ew.20.relog_tp4');
    assert.equal(last.do, 'Tap LOG READING.');
    assert.ok(holds(last.done, { job: 'job_1', tool: 'scope', power: 'on', probes: 'tp4', log: 'scope_tp4', state: 'e20_job_passed' }));
    // The lead raised the lab checker's step budget for Lesson 20 to 20 (it was 7) so the guide walks one whole job.
    assert.ok(LESSON_20.walkthrough.length <= 20);
    assert.ok(!WALK.steps.some((s: AnyRec) => /\bWith this reading logged\b/.test(s.why) && s.id !== last.id));
  });

  it('the "explain this screen" page: intro within its word caps, 3 to 5 lines a section, budgets, the words', () => {
    const g = GUIDE_20.screen;
    const words = (t: string) => t.trim().split(/\s+/).length;
    assert.ok(words(g.intro.learning) <= 30, `learning: ${words(g.intro.learning)} words`);
    assert.ok(words(g.intro.start) <= 40, `start: ${words(g.intro.start)} words`);
    for (const s of SCREEN_GUIDE_SECTIONS) {
      const lines: string[] = (g as AnyRec)[s.key];
      assert.ok(lines.length >= 3 && lines.length <= 5, `${s.key}: ${lines.length} lines`);
      const cap = s.place === 'high' ? SCREEN_GUIDE_BUDGET.high : SCREEN_GUIDE_BUDGET.low;
      if (s.key === 'tryThis') for (const l of lines) assert.ok(l.length <= SCREEN_GUIDE_BUDGET.tryItem, `tryThis: ${l.length}`);
      else assert.ok(lines.join(' ').length <= cap, `${s.key}: ${lines.join(' ').length} > ${cap}`);
    }
    const all = JSON.stringify(g);
    assert.doesNotMatch(all, /[→←↑↓▸►—–]| - |--/);
    assert.doesNotMatch(all, /\brecommend|\bquiz\b|\b(ensure|crucial|simply)\b|\bmains\b|\bgrey\b|\bcolour/i);
    assert.doesNotMatch(all, /\b(is|are|it’s|looks|seems|stays|remains|completely|perfectly|totally) safe\b/i);
    assert.doesNotMatch(all, /\byou can now|you will be able to|\bmaster\b/i);
    // every ALL-CAPS name in the screen guide is on the page
    const page = [read(`${DIR}/data/case20.ts`), read(`${DIR}/pages/CasePage.tsx`), read(`${DIR}/pages/lessonParts.tsx`), read(`${DIR}/benches/case20Model.ts`)].join('\n');
    for (const c of new Set(all.match(/\b[A-Z][A-Z0-9]{2,}(?: [A-Z0-9][A-Z0-9Ω]*)*\b/g) ?? [])) assert.ok(page.includes(c) || ['JOB 1', 'JOB 2', 'JOB 3'].includes(c), `${c} is not on the page`);
  });

  it('the screen guide’s numbers are what model20 prints', () => {
    const at = (job: string, v: V) => M.model20(v, job, false).bezel;
    const r = (job: string, tool: string, probes: string, power: string) => at(job, { tool, probes, power })[1].v;
    const should = (tool: string, probes: string, power: string) => at('job_1', { tool, probes, power })[2].v;
    const g = GUIDE_20.screen;
    // WHERE TO START: JOB 1, POWER ON, TP4 (the START probe position)
    assert.equal(M.START_20.probes, 'tp4');
    assert.equal(r('job_1', 'scope', 'tp4', 'on'), '0 V');
    assert.equal(should('scope', 'tp4', 'on'), '498.8 mV');
    assert.match(g.intro.start, /TP4 reads 0 V where SHOULD says 498\.8 mV/);
    // TRY THIS 1
    assert.equal(r('job_1', 'scope', 'tp2', 'on'), '0 V');
    assert.equal(should('scope', 'tp2', 'on'), '498.8 mV');
    assert.equal(r('job_1', 'scope', 'tp1', 'on'), '1 V');
    assert.match(g.tryThis[0], /TP2 reads 0 V where SHOULD says 498\.8 mV, and TP1 reads 1 V/);
    // TRY THIS 2
    assert.equal(r('job_1', 'meter_ohms', 'wiper_track', 'off'), 'OL');
    assert.equal(should('meter_ohms', 'wiper_track', 'off'), '5 kΩ');
    assert.equal(r('job_2', 'meter_ohms', 'wiper_track', 'off'), '5 kΩ');
    assert.match(g.tryThis[1], /WIPER TO TRACK reads OL, where SHOULD says 5 kΩ\. JOB 2 reads 5 kΩ there\./);
    // TRY THIS 3
    assert.equal(r('job_2', 'scope', 'tp2', 'on'), '500 mV');
    assert.equal(r('job_2', 'scope', 'tp3', 'on'), '0 V');
    assert.equal(r('job_2', 'meter_ohms', 'tp3_0v', 'off'), '1 MΩ');
    assert.match(g.tryThis[2], /TP2 reads 500 mV and TP3 reads 0 V\. With POWER OFF, TP3 TO 0 V reads 1 MΩ/);
  });
});

/* ── 5. the guide walked in node, both ways (rule 69) ────────────────────────────────────────────────────────── */

/** What the student does for each step's DO, through the page's locks. */
const DO: Record<string, (pg: Page) => void> = {
  hazard_go_on: (pg) => pg.hazard(F.hazardAnswer(CASE_20, pg.job, STOP_CHOICE_ID)),
  power_on: (pg) => assert.ok(pg.change('power', 'on')),
  log_tp4: (pg) => assert.ok(pg.log()),
  probe_tp2: (pg) => assert.ok(pg.change('probes', 'tp2')),
  log_tp2: (pg) => assert.ok(pg.log()),
  probe_tp1: (pg) => assert.ok(pg.change('probes', 'tp1')),
  log_tp1: (pg) => assert.ok(pg.log()),
  power_off_ohms: (pg) => {
    assert.ok(pg.change('power', 'off'));
    assert.ok(pg.change('tool', 'meter_ohms'));
  },
  wiper_track: (pg) => assert.ok(pg.change('probes', 'wiper_track')),
  log_wiper: (pg) => assert.ok(pg.log()),
  pick_diagnosis: (pg) => pg.dx(JOB('job_1').diagnosisId),
  pick_action: (pg) => pg.act(JOB('job_1').actionId),
  retest_scope: (pg) => assert.ok(pg.change('tool', 'scope')),
  retest_on: (pg) => assert.ok(pg.change('power', 'on')),
  retest_tp2: (pg) => assert.ok(pg.change('probes', 'tp2')),
  relog_tp2: (pg) => assert.ok(pg.log()),
  retest_tp4: (pg) => assert.ok(pg.change('probes', 'tp4')),
  relog_tp4: (pg) => assert.ok(pg.log()),
};
const NUMBER = /\d+(?:\.\d+)? ?(?:mV|V|kΩ|MΩ|Ω)(?![a-zA-Z])|\bOL\b/g;
/** Numbers a NOTICE quotes about a reading the bench is NOT showing (what another cause or a working unit reads). */
const HYPOTHETICAL: Record<string, string[]> = { wiper_track: ['0 Ω'] };

describe('5. GUIDE_20 walked in node', () => {
  it('the DO map is the lesson’s DO, word for word in what it taps', () => {
    assert.deepEqual(Object.keys(DO), LESSON_20.walkthrough.map((s: AnyRec) => s.id));
    assert.match(stepOf('power_off_ohms').do, /^Tap POWER and pick OFF, then tap TOOL and pick METER Ω\.$/);
  });

  it('(1) from START, in order: each done rule turns true exactly when its DO is done, with its NOTICE true on screen', () => {
    const pg = new Page();
    for (const s of WALK.steps) {
      const id = s.id.replace('ew.20.', '');
      assert.equal(holds(s.done, pg.reported()), false, `${id}: not done before its DO`);
      for (const k of s.keep ?? []) assert.ok(leafHolds(k.rule, pg.reported()), `${id}: ${k.hint} already holds (the earlier steps left it)`);
      DO[id]!(pg);
      const rep = pg.reported();
      assert.ok(holds(s.done, rep), `${id}: done once its DO is done (${JSON.stringify(rep)})`);
      for (const r of s.requires ?? []) assert.ok(holds(r.rule, rep), `${id}: ${r.restore} holds`);
      const m = pg.view();
      const shown = new Set(m.bezel.map((b: AnyRec) => b.v));
      const said = [...(control('probes').options as AnyRec[])].sort((x: AnyRec, y: AnyRec) => y.label.length - x.label.length).reduce((t: string, o: AnyRec) => t.split(o.label).join(''), s.notice);
      for (const n of said.match(NUMBER) ?? []) {
        if ((HYPOTHETICAL[id] ?? []).includes(n)) continue;
        assert.ok(shown.has(n), `${id}: NOTICE quotes ${n}; readouts show ${[...shown].join(', ')}`);
      }
      if (id === 'hazard_go_on') assert.equal(rep.state, 'e20_go_on');
      if (id === 'power_off_ohms') assert.equal(rep.probes, 'pot_track', 'PROBES moved to POT TRACK');
      if (id === 'log_wiper') {
        assert.equal(pg.p.before.ohm_wiper_track, 'OL');
        assert.ok(JOB('job_1').required.includes('ohm_wiper_track'), 'the line said NEEDED before');
      }
      if (id === 'log_tp4') assert.equal(pg.p.before.scope_tp4, '0 V');
      if (id === 'log_tp2') assert.equal(pg.p.before.scope_tp2, '0 V');
      if (id === 'log_tp1') assert.equal(pg.p.before.scope_tp1, '1 V');
      if (id === 'pick_diagnosis') assert.equal(pg.stage, 'act');
      if (id === 'pick_action') assert.deepEqual([pg.stage, pg.p.repaired], ['verify', true]);
      if (id === 'relog_tp2') assert.equal(pg.p.after.scope_tp2, '498.8 mV');
    }
    // The guide ends with JOB 1 passed (review CG-4-002).
    assert.equal(pg.stage, 'passed');
    assert.equal(pg.p.after.scope_tp4, '498.8 mV');
  });

  it('(1b) the merged step counts in either order of its two taps, and its NOTICE waits for POT TRACK', () => {
    const pg = new Page();
    for (const id of ['hazard_go_on', 'power_on', 'log_tp4', 'probe_tp2', 'log_tp2', 'probe_tp1', 'log_tp1']) DO[id]!(pg);
    const s = stepOf('power_off_ohms');
    assert.ok(pg.change('tool', 'meter_ohms'), 'TOOL first, with POWER ON');
    assert.equal(pg.reported().state, 'e20_ohms_refused');
    assert.equal(holds(s.done, pg.reported()), false);
    assert.ok(pg.change('power', 'off'));
    assert.ok(holds(s.done, pg.reported()));
    assert.ok(holds(s.requires[0].rule, pg.reported()));
    assert.ok(pg.change('probes', 'tp3_0v'));
    assert.equal(holds(s.requires[0].rule, pg.reported()), false, 'off POT TRACK the card shows its restore line');
    // Review 2026-12-15 (seen on screen): before the step's own taps TOOL is SCOPE, whose PROBES lane has no POT TRACK
    // position, so the card must not ask for it there.
    const before = new Page();
    for (const id of ['hazard_go_on', 'power_on', 'log_tp4', 'probe_tp2', 'log_tp2', 'probe_tp1', 'log_tp1']) DO[id]!(before);
    assert.equal(before.reported().tool, 'scope');
    assert.ok(holds(s.requires[0].rule, before.reported()), 'with TOOL on SCOPE the POT TRACK line is not shown');
  });

  it('(2) a kept setting left wrong: the step never counts and its hint is due', () => {
    // On JOB 2 every step's own action can be done, but JOB 1 is kept: nothing counts.
    {
      const pg = new Page();
      assert.ok(pg.setJob('job_2'));
      for (const s of WALK.steps) {
        const id = s.id.replace('ew.20.', '');
        DO[id]!(pg);
        assert.equal(holds(s.done, pg.reported()), false, `${id} on JOB 2`);
        assert.equal(leafHolds(s.keep[0].rule, pg.reported()), false);
        assert.equal(s.keep[0].hint, 'First, with POWER OFF, tap JOB and pick JOB 1.');
      }
    }
    // Each other kept setting, moved away just before the step, the step's DO then done.
    const WRONG: Record<string, [string, string]> = { tool: ['tool', 'meter_ohms'], probes: ['probes', 'tp3'], power: ['power', 'on'] };
    for (let i = 0; i < WALK.steps.length; i++) {
      const s = WALK.steps[i]!;
      const id = s.id.replace('ew.20.', '');
      for (const k of (s.keep ?? []).slice(1)) {
        const pg = new Page();
        for (const prev of WALK.steps.slice(0, i)) DO[prev.id.replace('ew.20.', '')]!(pg);
        const param = k.rule.param as string;
        let [p, val] = WRONG[param]!;
        if (param === 'tool' && k.rule.eq === 'meter_ohms') val = 'scope';
        if (param === 'power' && k.rule.eq === 'on') val = 'off';
        if (param === 'probes' && k.rule.eq === 'tp3') val = 'tp4';
        assert.ok(pg.change(p, val), `${id}: ${p} → ${val} is allowed`);
        try {
          DO[id]!(pg);
        } catch {
          // a DO the page refuses with the setting wrong (LOG READING) simply does not happen
        }
        const rep = pg.reported();
        assert.equal(leafHolds(k.rule, rep), false, `${id}: kept ${JSON.stringify(k.rule)} is wrong, so "${k.hint}" shows`);
        assert.equal(holds(s.done, rep), false, `${id} must not count with ${p} = ${rep[p]}`);
      }
    }
  });
});
