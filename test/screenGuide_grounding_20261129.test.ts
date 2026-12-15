/**
 * Screen Guide — Grounding & Electrical Fundamentals, Phase 4 pilot (Lesson 1,
 * 2026-11-29) — receipts.
 *
 *   1. every BUILT page has a complete guide (five sections, 1–5 bullets,
 *      TRY THIS 2–3) and the intro card (learning ≤ 30 words, start ≤ 40);
 *   2. every step fits its no-scroll budget (SCREEN_GUIDE_BUDGET);
 *   3. house copy rules: knowledge not skills, no "N of total", "suggest" not
 *      "recommend", no build notes, nothing called "safe", no standards names;
 *   4. the guide quotes the screen's REAL names — each pinned name is in the
 *      guide AND in the page's source or the lesson data;
 *   5. the numbers TRY THIS quotes are the engine's (idealResistiveLoad → the
 *      Calculator Lab), printed by the readouts' own formatters, on values the
 *      sliders can land on exactly;
 *   6. wiring: the lab screen hands the guide to its only built page; no
 *      placeholder pages; the harness entry exists;
 *   7. the drawing the guide describes: its KEY is exactly the lesson's
 *      figure.key; every wire joins two terminals that exist; junctions only
 *      where the short's jumper joins; the arrows run + → −; the AC trace is
 *      a real 60 Hz sine on the stated 50 ms time base;
 *   8. the walk: every lesson anchor resolves to a rack spot or a WalkAnchor
 *      on the page, and every done rule names a real control and a value it
 *      can reach.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = process.cwd();
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
/** Source with comments stripped — a name in a comment proves nothing. */
const code = (p: string) =>
  read(p)
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');

// The L1 engine calls the Calculator Lab, whose files import without
// extensions (the calc tests' hook).
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('.') && !/\.[cm]?[jt]sx?$/.test(specifier)) {
      const candidate = new URL(specifier + '.ts', context.parentURL);
      if (existsSync(fileURLToPath(candidate))) return { url: candidate.href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const G = '../src/screens/lab/grounding/';
const { GROUNDING_SCREEN_GUIDES } = await import(`${G}groundingScreenGuides.ts`);
const { LESSON_01 } = await import(`${G}data/lesson01.ts`);
const { idealResistiveLoad } = await import(`${G}engine/idealResistiveLoad.ts`);
const M = await import(`${G}art/circuit/model.ts`);
const GEO = await import(`${G}art/circuit/geometry.ts`);
const { lesson01Walk, ge01Anchor, GE01_RACK_ANCHORS, GE01_PAGE_ANCHORS } = await import(`${G}pages/lesson01Walk.ts`);
const { SCREEN_GUIDE_SECTIONS, SCREEN_GUIDE_BUDGET, SCREEN_INTRO_WORDS } = await import('../src/features/lab/screenGuide/types.ts');

type Guide = Record<string, string[]> & { intro?: { learning: string; start: string } };
const SECTION_KEYS: string[] = SCREEN_GUIDE_SECTIONS.map((s: { key: string }) => s.key);
const GUIDES = GROUNDING_SCREEN_GUIDES as Record<string, Guide>;
const textOf = (gd: Guide) => SECTION_KEYS.map((k) => gd[k].join('\n')).join('\n');
const allText = (gd: Guide) => `${gd.intro?.learning ?? ''}\n${gd.intro?.start ?? ''}\n${textOf(gd)}`;

const SRC_FILES = [
  'src/screens/lab/grounding/GroundingElectricalLabScreen.tsx',
  'src/screens/lab/grounding/pages/Lesson01Page.tsx',
  'src/screens/lab/grounding/art/circuit/scene.tsx',
  'src/screens/lab/grounding/data/lesson01.ts',
];
// The QUICK CHECKS are the lab's ONE copy since owner answer F4 (2026-12-15): DecisionCards.QuickChecks. A page that
// draws it has its words (and its WalkAnchor) on screen through that copy, so the copy is read with the page.
const QUICK_CHECKS_SRC = (() => {
  const d = code(`src/screens/lab/grounding/pages/DecisionCards.tsx`);
  return d.slice(d.indexOf('export function QuickChecks('), d.indexOf('export type CardAnchors'));
})();
const PAGE_SRC = SRC_FILES.map(code).join('\n');
const SRC = PAGE_SRC + (PAGE_SRC.includes('<QuickChecks') ? `\n${QUICK_CHECKS_SRC}` : '');

describe('1. every built page has a complete guide', () => {
  it('Lesson 1 only (the pilot builds one page) — and none for a page that does not exist', () => {
    assert.deepEqual(Object.keys(GUIDES), ['l01_electricity']);
  });
  for (const [id, gd] of Object.entries(GUIDES)) {
    it(`${id}: five sections, 1–5 bullets each; TRY THIS 2–3; the intro within its word caps`, () => {
      assert.deepEqual(Object.keys(gd).filter((k) => k !== 'intro').sort(), [...SECTION_KEYS].sort());
      for (const k of SECTION_KEYS) {
        assert.ok(Array.isArray(gd[k]) && gd[k].length >= 1 && gd[k].length <= 5, `${id}.${k}: 1–5 bullets`);
        for (const line of gd[k]) assert.ok(line.trim().length > 10, `${id}.${k}: a blank bullet`);
      }
      assert.ok(gd.tryThis.length >= 2 && gd.tryThis.length <= 3, 'TRY THIS is 2–3 experiments');
      assert.ok(gd.intro, 'no intro card');
      assert.ok(gd.intro.learning.trim().split(/\s+/).length <= SCREEN_INTRO_WORDS.learning, 'intro.learning over 30 words');
      assert.ok(gd.intro.start.trim().split(/\s+/).length <= SCREEN_INTRO_WORDS.start, 'intro.start over 40 words');
    });
  }
});

describe('2. every step fits its no-scroll budget', () => {
  it('low ≤ 410, high ≤ 700, one TRY THIS item ≤ 200', () => {
    const over: string[] = [];
    for (const [id, gd] of Object.entries(GUIDES)) {
      for (const s of SCREEN_GUIDE_SECTIONS as readonly { key: string; place: string }[]) {
        if (s.place === 'strip') {
          for (const item of gd.tryThis) if (item.length > SCREEN_GUIDE_BUDGET.tryItem) over.push(`${id}.tryThis (${item.length})`);
          continue;
        }
        const n = gd[s.key].join(' ').length;
        const cap = s.place === 'high' ? SCREEN_GUIDE_BUDGET.high : SCREEN_GUIDE_BUDGET.low;
        if (n > cap) over.push(`${id}.${s.key}: ${n} > ${cap}`);
      }
    }
    assert.deepEqual(over, []);
  });
});

describe('3. house copy rules', () => {
  for (const [id, gd] of Object.entries(GUIDES)) {
    it(`${id}: knowledge not skills, no totals, no "recommend", no build notes, no "safe", no standards`, () => {
      const t = allText(gd);
      assert.doesNotMatch(t, /\byou(’|')?ll (master|build|mix|be able)|\bmaster(y)?\b|\byou will learn to\b|\byou can now\b/i, 'claims a skill');
      assert.doesNotMatch(t, /\b\d+\s+of\s+\d+\b/i, 'an "N of total"');
      assert.doesNotMatch(t, /\brecommend/i, '"recommend" (house word is "suggest")');
      assert.doesNotMatch(t, /\b(TODO|FIXME|placeholder|walkthrough|phase \d|owner 20\d\d)\b/i, 'a build note in learner text');
      assert.doesNotMatch(t, /\bsafe(ly|ty)?\b/i, 'nothing is called "safe" (D7)');
      assert.doesNotMatch(t, /\b(AES\d+|NEC|OSHA|IEC 6\d+)\b/, 'a standard or authority name (D6)');
      assert.doesNotMatch(t, /\b(colour|centre|grey|behaviour|metre)\b/i, 'British spelling');
    });
  }
});

describe('4. the guide quotes the screen’s real names', () => {
  const NAMES: Record<string, string[]> = {
    l01_electricity: [
      'VOLTS', 'RESISTANCE', 'SWITCH', 'OPEN', 'CLOSED', 'VIEW', 'CIRCUIT', 'AC / DC', 'SHORT (DEMO)',
      'KEY', 'V · VOLTS', 'R · OHMS', 'I · AMPS', 'P · WATTS', 'QUICK CHECKS',
    ],
  };
  it('a name list for every guide', () => assert.deepEqual(Object.keys(NAMES).sort(), Object.keys(GUIDES).sort()));
  for (const [id, names] of Object.entries(NAMES)) {
    it(`${id}: every pinned name is on the screen AND in the guide`, () => {
      const gt = allText(GUIDES[id]);
      for (const n of names) {
        assert.ok(SRC.includes(n), `"${n}" is no longer in the page source or the lesson data — update the guide`);
        assert.ok(gt.includes(n), `the guide never names "${n}"`);
      }
    });
  }
  it('the dock labels are the lesson’s own control labels', () => {
    const labels = LESSON_01.interaction.controls.map((c: { label: string }) => c.label);
    assert.deepEqual(labels, ['VOLTS', 'RESISTANCE', 'SWITCH', 'VIEW', 'SHORT (DEMO)']);
    const page = code('src/screens/lab/grounding/pages/Lesson01Page.tsx');
    for (const id of ['volts', 'resistance', 'switch', 'view', 'short']) assert.match(page, new RegExp(`label: CTL\\.${id}\\.label`), `${id} key takes its label from the data`);
  });
});

describe('5. the numbers TRY THIS quotes are the engine’s', () => {
  const ok = (v: number, r: number, closed: boolean) => {
    const x = idealResistiveLoad(v, r, closed);
    assert.ok(x.ok, `${v} V / ${r} Ω refused`);
    return x;
  };
  it('6 V / 100 Ω → 0.06 A (60 mA), 0.36 W; 12 V → 0.12 A, 1.44 W; 12 V / 1000 Ω → 0.012 A (12 mA); open → 0 A, V stays 12.0 V', () => {
    const a = ok(6, 100, true);
    assert.equal(M.fmtAmps(a.amps), '0.06 A');
    assert.equal(M.fmtMilliamps(a.amps), '60 mA');
    assert.equal(M.fmtWatts(a.watts), '0.36 W');
    const b = ok(12, 100, true);
    assert.equal(M.fmtAmps(b.amps), '0.12 A');
    assert.equal(M.fmtWatts(b.watts), '1.44 W');
    const c = ok(12, 1000, true);
    assert.equal(M.fmtAmps(c.amps), '0.012 A');
    assert.equal(M.fmtMilliamps(c.amps), '12 mA');
    const d = ok(12, 100, false);
    assert.equal(M.fmtAmps(d.amps), '0 A');
    assert.equal(M.fmtVolts(d.sourceVolts), '12.0 V');
    const t = GUIDES.l01_electricity.tryThis.join('\n');
    for (const s of ['0.06 A (60 mA)', '0.36 W', '0.12 A', '1.44 W', '0.012 A (12 mA)', '0 A', '12.0 V']) assert.ok(t.includes(s), s);
  });
  it('the sliders land exactly on every value the guide and the walk ask for', () => {
    for (const v of [1, 6, 12]) assert.ok(M.VOLT_STEPS.includes(v), `${v} V`);
    for (const r of [10, 100, 1000]) assert.ok(M.OHM_STEPS.includes(r), `${r} Ω`);
    assert.equal(M.VOLT_STEPS[0], 1);
    assert.equal(M.VOLT_STEPS.at(-1), 12);
    assert.equal(M.OHM_STEPS[0], 10);
    assert.equal(M.OHM_STEPS.at(-1), 1000);
    // a lane position round-trips to its value (value → lane → value)
    for (const r of M.OHM_STEPS) assert.equal(M.stepAt(M.OHM_STEPS, M.laneOf(M.OHM_STEPS, r)), r);
    for (const v of M.VOLT_STEPS) assert.equal(M.stepAt(M.VOLT_STEPS, M.laneOf(M.VOLT_STEPS, v)), v);
  });
  it('RESISTANCE is a log taper: neighboring steps differ by a near-constant ratio', () => {
    const ratios = M.OHM_STEPS.slice(1).map((r: number, i: number) => r / M.OHM_STEPS[i]);
    for (const q of ratios) assert.ok(q > 1.1 && q < 1.32, `step ratio ${q}`);
  });
  it('the guide’s control ranges are the data’s', () => {
    const t = GUIDES.l01_electricity.control.join('\n');
    assert.match(t, /from 1 to 12 V/);
    assert.match(t, /10 to 1000 Ω/);
    const r = Object.fromEntries(LESSON_01.interaction.controls.map((c: { id: string; range?: string }) => [c.id, c.range]));
    assert.equal(r.volts, '1–12 V');
    assert.equal(r.resistance, '10–1000 Ω');
  });
});

describe('6. wiring', () => {
  const S = code('src/screens/lab/grounding/GroundingElectricalLabScreen.tsx');
  it('the only built page carries the guide; no placeholder pages', () => {
    assert.match(S, /guide: GROUNDING_SCREEN_GUIDES\.l01_electricity/);
    assert.equal((S.match(/Component:/g) ?? []).length, 1, 'one built page');
    assert.doesNotMatch(S, /coming soon|placeholder|Lesson 2/i);
    assert.match(S, /manualDone: true/);
    assert.match(S, /rack: true/);
    assert.match(S, /unitNoun="lesson"/);
  });
  it('the harness opens it at #labpreview/GroundingElectricalLab; since Phase 6 (2026-12-15) it also has a route and a Labs-menu row, hidden on store builds', () => {
    assert.match(read('src/dev/webPreviews.tsx'), /GroundingElectricalLab: GroundingElectricalLabScreen as ComponentType,/);
    assert.match(read('src/navigation/RootNavigator.tsx'), /<Stack\.Screen name="GroundingElectricalLab" getComponent=\{Lazy\.GroundingElectricalLab\}/);
    const catalog = read('src/screens/lab/labCatalog.ts');
    const gate = catalog.indexOf('...(safetyElectricalVisible()');
    const row = catalog.indexOf("route: 'GroundingElectricalLab' as const, key: 'af_grounding_electrical'");
    assert.ok(gate > 0 && row > gate && catalog.indexOf('\n    : []),', gate) > row, 'one row, inside the hidden-until-approved switch');
    assert.equal(catalog.split("'GroundingElectricalLab'").length - 1, 1, 'named once');
  });
  it('the page marks itself done only when every check is right, and calls no credit yet', () => {
    const P = code('src/screens/lab/grounding/pages/Lesson01Page.tsx');
    assert.match(P, /L\.checks\.every\(\(q\) => \(answers\[q\.id\] \?\? \[\]\)\.includes\(q\.correctId\)\)/);
    assert.doesNotMatch(P, /markLabUnit|labCompletion/);
  });
});

describe('7. the drawing the guide describes', () => {
  it('its KEY is exactly the lesson’s figure.key (12 lines, in order) and is drawn in the stage', () => {
    assert.equal(LESSON_01.figure.key.length, 12);
    assert.equal(M.KEY_SYMBOLS.length, LESSON_01.figure.key.length);
    assert.equal(GEO.KEY_ITEMS, LESSON_01.figure.key.length);
    assert.match(code('src/screens/lab/grounding/pages/Lesson01Page.tsx'), /keyItems: L\.figure\.key/);
    assert.match(code('src/screens/lab/grounding/art/circuit/scene.tsx'), /<WalkAnchor id="ge\.01\.key"/);
  });
  it('every connection joins two terminals that exist; every wire runs from its first terminal to its second', () => {
    const terms = new Set(M.PARTS.flatMap((p: { terminals: string[] }) => p.terminals));
    for (const c of M.connectionsFor(true)) {
      assert.ok(terms.has(c.from) && terms.has(c.to), c.id);
      assert.ok(GEO.TERMINALS[c.from] && GEO.TERMINALS[c.to], `${c.id}: placed`);
    }
    for (const c of M.LOOP) {
      const pts = GEO.WIRE_POINTS[c.id];
      assert.deepEqual(pts[0], GEO.TERMINALS[c.from], `${c.id} starts at ${c.from}`);
      assert.deepEqual(pts.at(-1), GEO.TERMINALS[c.to], `${c.id} ends at ${c.to}`);
    }
  });
  it('junctions only where the short’s jumper joins the resistor leads, and only in the short', () => {
    assert.equal(M.connectionsFor(false).some((c: { id: string }) => c.id === 'jumper'), false);
    assert.equal(M.SHORT_JUNCTIONS.length, 2);
    for (const j of M.SHORT_JUNCTIONS) assert.equal(GEO.TERMINALS[j.jumper].y, GEO.TERMINALS[j.joins].y, 'on the lead');
  });
  it('the arrows run from the + terminal to the − terminal; the short path skips the resistor', () => {
    for (const short of [false, true]) {
      const f = GEO.flowPath(short);
      assert.deepEqual(f.pts[0], GEO.TERMINALS['battery.pos']);
      assert.deepEqual(f.pts.at(-1), GEO.TERMINALS['battery.neg']);
      assert.ok(f.length > 0 && f.cum.at(-1) === f.length);
    }
    const p = GEO.pointAlong(GEO.flowPath(false).pts, GEO.flowPath(false).cum, 0);
    assert.deepEqual([p.x, p.y], [GEO.TERMINALS['battery.pos'].x, GEO.TERMINALS['battery.pos'].y]);
    const s = GEO.flowPath(true);
    assert.ok(s.pts.some((q: { y: number }) => q.y > GEO.RAIL.bottom + 10), 'the short path dips through the jumper');
  });
  it('true proportions: every part is drawn at the same mm scale', () => {
    const mm = (id: string) => M.PARTS.find((p: { id: string }) => p.id === id).sizeMm;
    assert.equal(GEO.BATTERY.w, mm('battery').w * GEO.MM);
    assert.equal(GEO.BATTERY.h, mm('battery').h * GEO.MM);
    assert.equal(GEO.AMMETER.w, mm('ammeter').w * GEO.MM);
    assert.equal(GEO.RESISTOR.w, mm('resistor').w * GEO.MM);
    assert.equal(GEO.RESISTOR.h, mm('resistor').h * GEO.MM);
  });
  it('the AC trace is a real 60 Hz sine on the 50 ms time base: three cycles, a zero crossing every half cycle', () => {
    assert.equal(M.AC_EXAMPLE_HZ, 60);
    assert.equal(M.TRACE_WINDOW_MS, 50);
    const z = GEO.acZeroCrossingsMs(60, 50);
    assert.equal(z.length, 7); // 0, 8.33, …, 50 → 3 full cycles
    const panel = { x: 0, y: 0, w: 300, h: 100 };
    const d = GEO.acTracePathD(panel, 60, 50, 300);
    const pts = [...d.matchAll(/[ML]([\d.]+) ([\d.]+)/g)].map((m) => ({ x: Number(m[1]), y: Number(m[2]) }));
    assert.equal(pts.length, 301);
    assert.equal(pts[0].y, 50, 'starts on zero');
    assert.ok(Math.abs(pts[300].y - 50) < 1e-6, 'ends on zero after 3 cycles');
    assert.ok(Math.min(...pts.map((p) => p.y)) < 6 && Math.max(...pts.map((p) => p.y)) > 94, 'reaches both polarities');
    // the DC line keeps one polarity: never below the zero line
    for (const v of [1, 6, 12]) assert.ok(GEO.dcLevelY(panel, v, 12) < 50);
  });
  it('the short circuit is never a number (D53): the stage and the bezel print words', () => {
    const P = code('src/screens/lab/grounding/pages/Lesson01Page.tsx');
    assert.match(P, /v: 'WARNING', sub: 'no number'/);
    assert.doesNotMatch(P, /idealResistiveLoad\([^)]*,\s*0\s*,/);
  });
});

describe('8. the walk', () => {
  const walk = lesson01Walk(LESSON_01);
  const pageSrc = code('src/screens/lab/grounding/pages/Lesson01Page.tsx') + code('src/screens/lab/grounding/art/circuit/scene.tsx');
  it('every lesson anchor resolves: a dock key / lane / the readouts, or a WalkAnchor on the page', () => {
    const all = [...LESSON_01.tour.flatMap((t: { anchor: string | string[] }) => [t.anchor].flat()), ...LESSON_01.walkthrough.flatMap((s: { anchor: string | string[] }) => [s.anchor].flat())];
    for (const a of all) {
      const r = ge01Anchor(a);
      if (r !== a) {
        assert.ok(Object.values(GE01_RACK_ANCHORS).includes(r), `${a} → ${r}`);
        continue;
      }
      assert.ok((GE01_PAGE_ANCHORS as readonly string[]).includes(a), `${a} is not a page anchor`);
      // The checks anchor is handed to the one QUICK CHECKS, which wraps itself in it (F4, 2026-12-15).
      const viaQuickChecks = pageSrc.includes(`anchor="${a}"`) && pageSrc.includes('<QuickChecks') && QUICK_CHECKS_SRC.includes('<WalkAnchor id={anchor} style={styles.checks}>');
      assert.ok(pageSrc.includes(`id="${a}"`) || pageSrc.includes(`'${a}'`) || viaQuickChecks, `${a} is not wrapped in a WalkAnchor on the page`);
    }
  });
  it('every done rule names a dock control and a value it can reach', () => {
    const reach: Record<string, (v: unknown) => boolean> = {
      volts: (v) => M.VOLT_STEPS.includes(v as number),
      resistance: (v) => M.OHM_STEPS.includes(v as number),
      switch: (v) => M.SWITCH_POSITIONS.includes(v as string),
      view: (v) => M.VIEWS.includes(v as string),
    };
    const ruled = walk.steps.filter((s: { done?: unknown }) => s.done);
    assert.equal(ruled.length, LESSON_01.walkthrough.filter((s: { target?: unknown }) => s.target).length);
    for (const s of ruled) {
      const r = s.done as { param: string; eq: unknown };
      assert.ok(reach[r.param], `${s.id}: ${r.param} is not a control`);
      assert.ok(reach[r.param](r.eq), `${s.id}: ${r.param} cannot reach ${String(r.eq)}`);
    }
    // the page reports exactly these names to the walk
    assert.match(code('src/screens/lab/grounding/pages/Lesson01Page.tsx'), /useWalkState\(\{ volts, resistance: ohms, switch: sw, view, short, picks \}\)/);
  });
  it('step ids are the lesson’s stable ids; the start state leaves every step still to do', () => {
    assert.deepEqual(walk.steps.map((s: { id: string }) => s.id), LESSON_01.walkthrough.map((s: { id: string }) => `ge.01.${s.id}`));
    assert.equal(M.START.switchPos, 'open');
    assert.notEqual(M.START.ohms, 100);
    assert.notEqual(M.START.volts, 6);
    assert.notEqual(M.START.view, 'ac_dc');
  });
  it('SHORT (DEMO) has no "Show me" setter: a hazard picture is always the learner’s own tap', () => {
    const P = code('src/screens/lab/grounding/pages/Lesson01Page.tsx');
    const setters = P.slice(P.indexOf('const walkSetters'), P.indexOf('const walk: WalkBinding'));
    assert.doesNotMatch(setters, /\bshort:/);
  });
});
