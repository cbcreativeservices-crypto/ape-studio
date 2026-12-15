/**
 * Grounding & Electrical Fundamentals, Phase 4 page group A (Lessons 3, 4, 6;
 * 2026-11-29) — receipts.
 *
 *   1. every group-A page has a complete screen guide (five sections, 1–5
 *      bullets, TRY THIS 2–3) and the intro card within its word caps;
 *   2. every step fits its no-scroll budget;
 *   3. house copy rules, in the guides AND in the pages' and drawings' own
 *      words: knowledge not skills, no totals, no "recommend", no build notes,
 *      nothing called "safe", no standards names, American spelling;
 *   4. the guides quote the screens' REAL names (in the guide AND the source);
 *   5. the numbers the guides quote are the engines', through the readouts'
 *      own formatters, on values the controls can reach;
 *   6. wiring: group A registers exactly its three built pages, each a rack
 *      page that marks itself done only when every check is right;
 *   7. the drawings: each KEY is exactly the lesson's figure.key; Lesson 3's
 *      drawn ratings agree with the engine's weakest rating and its layout
 *      never overlaps; Lesson 4's bond is inside the source only, its fault
 *      path ends in the source (never the soil), and each case draws what the
 *      engine says; Lesson 6's traces are the engine's on one time base;
 *   8. the walks: every anchor resolves, every done rule is reachable, the
 *      start state leaves every step to do, tap words carry tap targets, and
 *      no stop-work / escalate / choice step can be "shown";
 *   9. motion gates are read outside the Skia canvas; text ≥ 9 pt.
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

// The walkthrough engine's files import without extensions (the calc tests' hook).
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
const { GROUNDING_SCREEN_GUIDES_A } = await import(`${G}groundingScreenGuidesA.ts`);
const { LESSON_03 } = await import(`${G}data/lesson03.ts`);
const { LESSON_04 } = await import(`${G}data/lesson04.ts`);
const { LESSON_06 } = await import(`${G}data/lesson06.ts`);
const DIST = await import(`${G}engine/evaluateDistribution.ts`);
const FAULT = await import(`${G}engine/evaluateFaultScenario.ts`);
const DIFF = await import(`${G}engine/differentialSignal.ts`);
const M3 = await import(`${G}art/distribution/model.ts`);
const GEO3 = await import(`${G}art/distribution/geometry.ts`);
const M4 = await import(`${G}art/faultPaths/model.ts`);
const GEO4 = await import(`${G}art/faultPaths/geometry.ts`);
const M6 = await import(`${G}art/balanced/model.ts`);
const GEO6 = await import(`${G}art/balanced/geometry.ts`);
const KEYG = await import(`${G}art/keyStripA/geometry.ts`);
const W3 = await import(`${G}pages/lesson03Walk.ts`);
const W4 = await import(`${G}pages/lesson04Walk.ts`);
const W6 = await import(`${G}pages/lesson06Walk.ts`);
const { GROUNDING_WALKS } = await import(`${G}pages/groundingGuides.ts`);
const { TAP_WORDS } = await import('../src/features/lab/walkthrough/tapTargets.ts');
const { ruleShowable } = await import('../src/features/lab/walkthrough/evaluate.ts');
const { SCREEN_GUIDE_SECTIONS, SCREEN_GUIDE_BUDGET, SCREEN_INTRO_WORDS } = await import('../src/features/lab/screenGuide/types.ts');

type Guide = Record<string, string[]> & { intro?: { learning: string; start: string } };
const SECTION_KEYS: string[] = SCREEN_GUIDE_SECTIONS.map((s: { key: string }) => s.key);
const GUIDES = GROUNDING_SCREEN_GUIDES_A as Record<string, Guide>;
const textOf = (gd: Guide) => SECTION_KEYS.map((k) => gd[k].join('\n')).join('\n');
const allText = (gd: Guide) => `${gd.intro?.learning ?? ''}\n${gd.intro?.start ?? ''}\n${textOf(gd)}`;

const P = 'src/screens/lab/grounding/';
const FILES = {
  l03: [`${P}pages/Lesson03Page.tsx`, `${P}art/distribution/scene.tsx`, `${P}art/distribution/model.ts`, `${P}data/lesson03.ts`, `${P}engine/evaluateDistribution.ts`],
  l04: [`${P}pages/Lesson04Page.tsx`, `${P}art/faultPaths/scene.tsx`, `${P}art/faultPaths/model.ts`, `${P}data/lesson04.ts`],
  l06: [`${P}pages/Lesson06Page.tsx`, `${P}art/balanced/scene.tsx`, `${P}art/balanced/model.ts`, `${P}data/lesson06.ts`],
} as const;
// The QUICK CHECKS are the lab's ONE copy since owner answer F4 (2026-12-15): DecisionCards.QuickChecks. A page that
// draws it has its words (and its WalkAnchor) on screen through that copy, so the copy is read with the page.
const QUICK_CHECKS_SRC = (() => {
  const d = code(`${P}pages/DecisionCards.tsx`);
  return d.slice(d.indexOf('export function QuickChecks('), d.indexOf('export type CardAnchors'));
})();
const SRC = {
  l03_distribution: FILES.l03.map(code).join('\n'),
  l04_grounding_paths: FILES.l04.map(code).join('\n'),
  l06_balanced: FILES.l06.map(code).join('\n'),
} as Record<string, string>;
const MY_TSX = [
  `${P}pages/Lesson03Page.tsx`,
  `${P}pages/Lesson04Page.tsx`,
  `${P}pages/Lesson06Page.tsx`,
  `${P}pages/lessonPartsA.tsx`,
  `${P}art/distribution/scene.tsx`,
  `${P}art/faultPaths/scene.tsx`,
  `${P}art/balanced/scene.tsx`,
  `${P}art/keyStripA/scene.tsx`,
];
const LESSONS = { l03_distribution: LESSON_03, l04_grounding_paths: LESSON_04, l06_balanced: LESSON_06 } as Record<string, typeof LESSON_03>;

describe('1. every group-A page has a complete guide', () => {
  it('exactly Lessons 3, 4 and 6', () => {
    assert.deepEqual(Object.keys(GUIDES).sort(), ['l03_distribution', 'l04_grounding_paths', 'l06_balanced']);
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
      const lw = gd.intro.learning.trim().split(/\s+/).length;
      const sw = gd.intro.start.trim().split(/\s+/).length;
      assert.ok(lw <= SCREEN_INTRO_WORDS.learning, `intro.learning is ${lw} words`);
      assert.ok(sw <= SCREEN_INTRO_WORDS.start, `intro.start is ${sw} words`);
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

/** The string literals of a source file (learner-facing words live there). */
const literals = (src: string): string[] => [...src.matchAll(/'((?:[^'\\\n]|\\.)*)'|`((?:[^`\\]|\\.)*)`|>([^<>{}\n]*[A-Za-z][^<>{}\n]*)</g)].map((m) => m[1] ?? m[2] ?? m[3] ?? '');

describe('3. house copy rules', () => {
  const rules = (t: string, where: string) => {
    assert.doesNotMatch(t, /\byou(’|')?ll (master|build|mix|be able)|\bmaster(y)?\b|\byou will learn to\b|\byou can now\b/i, `${where}: claims a skill`);
    assert.doesNotMatch(t, /\b\d+\s+of\s+\d+\b/i, `${where}: an "N of total"`);
    assert.doesNotMatch(t, /\brecommend/i, `${where}: "recommend"`);
    assert.doesNotMatch(t, /\bsafe(ly|ty)?\b/i, `${where}: nothing is called "safe" (D7)`);
    assert.doesNotMatch(t, /\b(AES\d+|NEC|OSHA|IEC 6\d+)\b/, `${where}: a standard or authority name (D6)`);
    assert.doesNotMatch(t, /\b(colour|centre|grey|behaviour|metre|practise)\b/i, `${where}: British spelling`);
  };
  for (const [id, gd] of Object.entries(GUIDES)) {
    it(`${id}: the guide`, () => {
      rules(allText(gd), id);
      assert.doesNotMatch(allText(gd), /\b(TODO|FIXME|placeholder|walkthrough|phase \d|owner 20\d\d)\b/i, 'a build note in learner text');
    });
  }
  it('the pages’ and drawings’ own words', () => {
    for (const f of MY_TSX) {
      const words = literals(code(f))
        .filter((s) => /[A-Za-z]{3}/.test(s) && !/^[a-z]+[A-Z]/.test(s)) // skip identifiers
        .join('\n');
      rules(words, f);
    }
  });
  it('the meters never print a green "within" (D7: never green "safe")', () => {
    const s = code(`${P}art/distribution/scene.tsx`) + code(`${P}pages/Lesson03Page.tsx`);
    assert.doesNotMatch(s, /colors\.green/);
    assert.match(s, /within: '#8fb8ff'/);
  });
});

describe('4. the guides quote the screens’ real names', () => {
  const NAMES: Record<string, string[]> = {
    l03_distribution: [
      'EQUIPMENT', 'CIRCUIT', 'B STRIP', 'UPSTREAM', 'VERIFIED', 'UNKNOWN', '20 A DISTRIBUTION', '15 A STRIP', 'UNPLUG ALL',
      'METER', 'EXISTING', 'BREAKER', 'CORD', 'STRIP', 'KEY', 'SUBWOOFER', 'LIGHTING',
      'WITHIN THE STATED RATINGS', 'EXCEEDS', 'NOT VERIFIED', 'QUICK CHECKS',
    ],
    l04_grounding_paths: [
      'CASE', 'NORMAL', 'FAULT (PE INTACT)', 'PE MISSING', 'CLASS II', 'SOURCE', 'N–PE BOND', 'KEY',
      'LOAD PATH', 'CHASSIS', 'BREAKER / FUSE', 'IDLE', 'FAULT PATH', 'MAY OPERATE', 'BROKEN', 'MAY NOT OPERATE', 'MAY STAY LIVE', 'NONE', 'INSULATED',
      'STOP WORK', 'SIGNAL CABLE PANEL', 'SHIELD (BRAID)', 'SIGNAL REF', 'QUICK CHECKS',
    ],
    l06_balanced: [
      'NOISE', 'MISMATCH', 'SOURCE', 'DIFFERENTIAL', 'IMPEDANCE-BALANCED', 'UNBALANCED', 'CABLE PICKER', 'JOB 2',
      'RATED SPEAKER CABLE', 'INSTRUMENT CABLE, THEN DI, THEN XLR', 'RESIDUAL', 'OUTPUT', 'DIFFERENTIAL RECEIVER', 'KEY',
      'MALE · PIN SIDE', 'TIP', 'RING', 'SLEEVE', 'QUICK CHECKS',
    ],
  };
  it('a name list for every guide', () => assert.deepEqual(Object.keys(NAMES).sort(), Object.keys(GUIDES).sort()));
  for (const [id, names] of Object.entries(NAMES)) {
    it(`${id}: every pinned name is on the screen AND in the guide`, () => {
      const gt = allText(GUIDES[id]);
      const partsA = code(`${P}pages/lessonPartsA.tsx`);
      const all = SRC[id] + partsA + code(`${P}art/keyStripA/scene.tsx`) + (partsA.includes('<QuickChecks') ? QUICK_CHECKS_SRC : '');
      for (const n of names) {
        assert.ok(all.includes(n), `"${n}" is no longer in the page source or the lesson data — update the guide`);
        assert.ok(gt.includes(n), `the guide never names "${n}"`);
      }
    });
  }
  it('the dock labels are the lessons’ own control labels', () => {
    const want: Record<string, string[]> = {
      l03_distribution: ['cards', 'circuit', 'strip_b', 'upstream'],
      l04_grounding_paths: ['case'],
      l06_balanced: ['noise', 'mismatch', 'source', 'job'],
    };
    const page: Record<string, string> = { l03_distribution: FILES.l03[0], l04_grounding_paths: FILES.l04[0], l06_balanced: FILES.l06[0] };
    for (const [id, ids] of Object.entries(want)) {
      assert.deepEqual(LESSONS[id].interaction.controls.map((c: { id: string }) => c.id), ids, id);
      const src = code(page[id]);
      for (const c of ids) assert.match(src, new RegExp(`label: CTL\\.${c}\\.label`), `${id}: the ${c} key takes its label from the data`);
    }
  });
});

describe('5. the numbers the guides quote are the engines’', () => {
  const l03 = (placements: Record<string, string>, stripB: '20' | '15', upstream: 'verified' | 'unknown') => {
    const r = DIST.evaluateLesson03({ placements, stripB, upstream });
    assert.ok(r.ok);
    return Object.fromEntries(r.circuits.map((c: { id: string }) => [c.id, c]));
  };
  const all = (c: string) => Object.fromEntries(DIST.L03_EQUIPMENT.map((e: { id: string }) => [e.id, c]));
  it('L3: all six on A → 18.7 A of cards, 20.7 A total against 15 A, EXCEEDS', () => {
    const c = l03(all('A'), '20', 'verified');
    assert.equal(M3.fmtA(c.A.equipmentA), '18.7 A');
    assert.equal(M3.fmtA(c.A.totalA), '20.7 A');
    assert.equal(c.A.limitingRatingA, 15);
    assert.equal(DIST.VERDICT_LABEL[c.A.verdict], 'EXCEEDS');
    const t = GUIDES.l03_distribution.tryThis.join('\n') + GUIDES.l03_distribution.intro.start;
    for (const s of ['20.7 A', '15 A', '18.7 A', 'EXCEEDS']) assert.ok(t.includes(s), s);
  });
  it('L3: sub and lighting on B → A 10.7 A, B 10 A, both WITHIN THE STATED RATINGS', () => {
    const p = { ...all('A'), sub: 'B', lighting: 'B' };
    const c = l03(p, '20', 'verified');
    assert.equal(M3.fmtA(c.A.totalA), '10.7 A');
    assert.equal(M3.fmtA(c.B.totalA), '10 A');
    assert.equal(c.A.verdict, 'within_stated_ratings');
    assert.equal(c.B.verdict, 'within_stated_ratings');
    assert.equal(DIST.lesson03StateId({ placements: p, stripB: '20', upstream: 'verified' }), 'split');
    const t = GUIDES.l03_distribution.tryThis[1];
    for (const s of ['10.7 A', '10 A', 'WITHIN THE STATED RATINGS']) assert.ok(t.includes(s), s);
  });
  it('L3: the 15 A STRIP and both speakers on B → B 17 A against 15 A, EXCEEDS', () => {
    const p = { ...all('A'), sub: 'B', lighting: 'B', speaker_1: 'B', speaker_2: 'B' };
    const c = l03(p, '15', 'verified');
    assert.equal(M3.fmtA(c.B.totalA), '17 A');
    assert.equal(c.B.limitingRatingA, 15);
    assert.equal(c.B.limitedBy, 'strip');
    assert.equal(c.B.verdict, 'exceeds');
    assert.ok(GUIDES.l03_distribution.tryThis[2].includes('17 A against 15 A'));
  });
  it('L3: UNKNOWN shows NOT VERIFIED and no total on both circuits', () => {
    const c = l03(all('A'), '20', 'unknown');
    for (const id of ['A', 'B']) {
      assert.equal(c[id].totalA, null);
      assert.equal(DIST.VERDICT_LABEL[c[id].verdict], 'NOT VERIFIED');
    }
  });
  it('L3: tapping reaches the walk’s states (no drag): six taps → all_on_a; CIRCUIT B, SUBWOOFER, LIGHTING → split', () => {
    let p = M3.START.placing;
    for (const e of DIST.L03_EQUIPMENT) p = M3.tapCard(p, e.id);
    assert.equal(DIST.lesson03StateId({ placements: p.placements, stripB: '20', upstream: 'verified' }), 'all_on_a');
    // Audit G-C-001 (2026-12-14): CIRCUIT only chooses where a tap puts a
    // card; picking it moves nothing, so the two cards are tapped after it.
    p = M3.pickCircuit(p, 'B');
    assert.equal(DIST.lesson03StateId({ placements: p.placements, stripB: '20', upstream: 'verified' }), 'all_on_a');
    p = M3.tapCard(p, 'sub');
    p = M3.tapCard(p, 'lighting');
    assert.equal(DIST.lesson03StateId({ placements: p.placements, stripB: '20', upstream: 'verified' }), 'split');
    assert.equal(DIST.lesson03StateId({ placements: p.placements, stripB: '15', upstream: 'verified' }), 'strip_limit');
    p = M3.unplugSelected(p);
    assert.equal(p.placements.lighting, undefined);
    assert.deepEqual(M3.unplugAll(p).placements, {});
  });
  it('L3: the continuous-load detail’s 15.5 A is the engine’s, and it fails the 15 A example', () => {
    const x = DIST.continuousLoadCheck(10, 3, 15);
    assert.equal(x.equivalentA, 15.5);
    assert.equal(x.verdict, 'exceeds');
    const d = LESSON_03.details.find((q: { title: string }) => /Continuous/.test(q.title));
    assert.ok(d.body.join(' ').includes('15.5 A'));
  });
  it('L4: each case’s readouts are the guide’s words', () => {
    const rd = (c: string) => Object.fromEntries(M4.faultReadouts(FAULT.evaluateFaultScenario(c)).map((x: { k: string; v: string }) => [x.k, x.v]));
    assert.equal(rd('normal').PE, 'IDLE');
    assert.equal(rd('fault_pe').PE, 'FAULT PATH');
    assert.equal(rd('fault_pe')['BREAKER / FUSE'], 'MAY OPERATE');
    assert.equal(rd('pe_missing').PE, 'BROKEN');
    assert.equal(rd('pe_missing')['BREAKER / FUSE'], 'MAY NOT OPERATE');
    assert.equal(rd('pe_missing').CHASSIS, 'MAY STAY LIVE');
    assert.equal(rd('class2').PE, 'NONE');
    assert.equal(rd('class2').CHASSIS, 'INSULATED');
    for (const c of FAULT.FAULT_CASES) assert.equal(rd(c)['LOAD PATH'], 'L, THEN N');
    for (const c of FAULT.FAULT_CASES) for (const r of M4.faultReadouts(FAULT.evaluateFaultScenario(c))) assert.doesNotMatch(`${r.v} ${r.sub ?? ''} ${r.vA11y ?? ''}`, /\d\s*(m?A|V)\b/, 'no shock number');
  });
  it('L4: the STOP WORK plate quotes the lesson’s own alert', () => {
    const a = LESSON_04.interaction.states.find((s: { id: string }) => s.id === 'pe_missing').alert;
    const w = M4.stopWords(a);
    assert.equal(w.head, 'STOP WORK');
    assert.ok(a.includes(w.line) && w.line.length > 20);
  });
  it('L6: RESIDUAL reads 5 % at NOISE 100 % and MISMATCH 5 %, 0 % matched, 100 % unbalanced, none with no noise', () => {
    const res = (n: number, m: number, s: string) => M6.tracesFor(n, m, s).residualPct;
    assert.equal(res(100, 5, 'differential'), 5);
    assert.equal(res(100, 0, 'differential'), 0);
    assert.equal(res(100, 0, 'impedance_balanced'), 0);
    assert.equal(res(100, 5, 'impedance_balanced'), 5);
    assert.equal(res(100, 5, 'unbalanced'), 100);
    assert.equal(res(0, 5, 'differential'), null);
    const rd = Object.fromEntries(M6.balancedReadouts(100, 5, 'differential', M6.tracesFor(100, 5, 'differential')).map((x: { k: string; v: string; sub?: string }) => [x.k, `${x.v} ${x.sub ?? ''}`.trim()]));
    assert.equal(rd.RESIDUAL, '5 % of n');
    assert.ok(GUIDES.l06_balanced.tryThis[0].includes('RESIDUAL reads 5 % of n'));
    assert.ok(GUIDES.l06_balanced.tryThis[1].includes('100 %'));
  });
  it('L6: the faders land exactly on every value the guide and the walk ask for', () => {
    for (const v of [0, 100]) assert.ok(M6.NOISE_STEPS.includes(v));
    for (const v of [0, 5, 10]) assert.ok(M6.MISMATCH_STEPS.includes(v));
    for (const v of M6.NOISE_STEPS) assert.equal(M6.stepAt(M6.NOISE_STEPS, M6.laneOf(M6.NOISE_STEPS, v)), v);
    for (const v of M6.MISMATCH_STEPS) assert.equal(M6.stepAt(M6.MISMATCH_STEPS, M6.laneOf(M6.MISMATCH_STEPS, v)), v);
    const r = Object.fromEntries(LESSON_06.interaction.controls.map((c: { id: string; range?: string }) => [c.id, c.range]));
    assert.equal(r.noise, '0–100 %');
    assert.equal(r.mismatch, '0–10 %');
  });
  it('L6: the CABLE PICKER answers each job with the lesson’s own answer; a wrong pick names the job it belongs to', () => {
    assert.deepEqual(M6.JOBS.map((j: { id: string }) => j.id), LESSON_06.interaction.states.filter((s: { id: string }) => s.id.startsWith('job_')).map((s: { id: string }) => s.id));
    assert.equal(new Set(M6.JOBS.map((j: { answer: string }) => j.answer)).size, 5, 'each cable answers one job');
    assert.equal(M6.JOBS.find((j: { id: string }) => j.id === 'job_guitar').answer, 'inst_di_xlr');
    assert.equal(M6.jobOfCable('speaker'), 'job_passive');
    const P6 = code(FILES.l06[0]);
    assert.match(P6, /Not quite\. \$\{cable\} is the answer to \$\{STATE\[other\]\?\.label/);
  });
});

describe('6. wiring', () => {
  const A = code(`${P}pages/groupA.ts`);
  it('group A registers exactly Lessons 3, 4 and 6, each a rack page with its guide that marks itself done', () => {
    assert.deepEqual([...A.matchAll(/num: (\d+)/g)].map((m) => Number(m[1])), [3, 4, 6]);
    for (const [n, id] of [['03', 'l03_distribution'], ['04', 'l04_grounding_paths'], ['06', 'l06_balanced']]) {
      assert.match(A, new RegExp(`Component: Lesson${n}Page, manualDone: true, rack: true, guide: GROUNDING_SCREEN_GUIDES_A\\.${id}`));
    }
    assert.doesNotMatch(A, /coming soon|placeholder/i);
    assert.match(code(`${P}GroundingElectricalLabScreen.tsx`), /\.\.\.GROUP_A_PAGES/);
  });
  it('a page marks itself done only when every check is right, and calls no credit yet', () => {
    const parts = code(`${P}pages/lessonPartsA.tsx`);
    assert.match(parts, /L\.checks\.every\(\(q\) => \(answers\[q\.id\] \?\? \[\]\)\.includes\(q\.correctId\)\)/);
    // owner answers D1 + D5 (2026-12-15): done also needs the state the guide asks for last, reached once
    assert.match(parts, /if \(allRight && goalReached && !ctx\.isDone\) ctx\.markDone\(\)/);
    for (const f of [FILES.l03[0], FILES.l04[0], FILES.l06[0]]) {
      const s = code(f);
      assert.match(s, /useLessonChecks\(L, ctx, goalReached\)/, f);
      assert.doesNotMatch(s, /markLabUnit|labCompletion|markDone\(/, f);
    }
  });
  it('checks: scored by choice id, a why after answering, a wrong pick never locks', () => {
    // Group A draws the lab's one QUICK CHECKS and keeps no copy of its own (owner answer F4, 2026-12-15); the
    // rules are pinned on that one copy (DecisionCards: QuickChecks → CheckCard → ChoiceList).
    const parts = code(`${P}pages/lessonPartsA.tsx`);
    assert.match(parts, /<QuickChecks checks=\{L\.checks\} anchor=\{anchor\} answers=\{answers\} allRight=\{allRight\} onPick=\{onPick\} goalLeft=\{goalLeft\} \/>/);
    assert.doesNotMatch(parts, /function CheckCard|const showWhy/);
    const D = code(`${P}pages/DecisionCards.tsx`);
    assert.match(QUICK_CHECKS_SRC, /const right = tried\.includes\(q\.correctId\)/);
    assert.match(QUICK_CHECKS_SRC, /<ChoiceList choices=\{q\.choices\} correctId=\{q\.correctId\} tried=\{tried\} onPick=\{onPick\} \/>/);
    assert.match(D, /const showWhy = picked \|\| right/);
    assert.doesNotMatch(D, /disabled=\{(right|picked)/, 'a choice never locks');
  });
  it('MORE DETAIL starts closed; glossary chips are only the lesson’s names', () => {
    const parts = code(`${P}pages/lessonPartsA.tsx`);
    assert.match(parts, /function DetailToggle[\s\S]*?useState\(false\)/);
    assert.match(parts, /<GlossaryChips names=\{L\.glossary\} \/>/);
  });
});

describe('7. the drawings', () => {
  it('each KEY is exactly its lesson’s figure.key, drawn in the stage', () => {
    assert.equal(M3.KEY_SYMBOLS.length, LESSON_03.figure.key.length);
    assert.equal(M4.KEY_SYMBOLS.length, LESSON_04.figure.key.length);
    assert.equal(M6.KEY_SYMBOLS.length, LESSON_06.figure.key.length);
    for (const f of [FILES.l03[0], FILES.l04[0], FILES.l06[0]]) assert.match(code(f), /keyItems: L\.figure\.key/, f);
    for (const [f, nn] of [[FILES.l03[1], '03'], [FILES.l04[1], '04'], [FILES.l06[1], '06']]) {
      const s = code(f);
      assert.match(s, new RegExp(`<WalkAnchor id="ge\\.${nn}\\.key"`), f);
      assert.match(s, /<KeyStripA\b/, f);
      assert.match(s, /items=\{st\.keyItems\}/, f);
    }
    // the key strip lays out every line
    for (const n of [9, 10, 12]) assert.equal(KEYG.keyLayout(343, 1, n).cells.length, n);
  });

  it('L3: the drawn ratings’ weakest equals the engine’s limit, for every B STRIP', () => {
    for (const stripB of ['20', '15']) {
      const r = DIST.evaluateLesson03({ placements: {}, stripB, upstream: 'verified' });
      assert.ok(r.ok);
      for (const c of r.circuits) {
        const drawn = Math.min(...M3.pathParts(c.id, stripB).map((p: { ratingA: number }) => p.ratingA));
        assert.equal(drawn, c.limitingRatingA, `${c.id} @ ${stripB}`);
        const engineCircuit = DIST.l03Circuits(stripB, 'verified').find((x: { id: string }) => x.id === c.id);
        assert.equal(M3.pathParts(c.id, stripB)[0].ratingA, engineCircuit.ratingA, 'the breaker is the engine’s');
      }
    }
    assert.ok(M3.METER_FULL_A >= 20.7);
  });
  it('L3: no two parts overlap, everything inside the glass, text ≥ 9 pt — phone, tall phone, tablet, full screen', () => {
    for (const [w, h] of [[343, 153], [343, 222], [390, 263], [700, 300], [900, 520]]) {
      const L = GEO3.distLayout(w, h);
      for (const v of Object.values(L.fs) as number[]) assert.ok(v >= 9, `${w}×${h}: a ${v} pt label`);
      for (const c of ['A', 'B'] as const) {
        const b = L.lanes[c];
        const boxes = [...b.cells, ...b.ex, b.strip, b.meter];
        for (let i = 0; i < boxes.length; i++) {
          const r = boxes[i];
          assert.ok(r.x >= -0.01 && r.y >= -0.01 && r.x + r.w <= w + 0.01 && r.y + r.h <= h + 0.01, `${w}×${h} ${c}: box ${i} outside`);
          for (let j = i + 1; j < boxes.length; j++) assert.ok(!GEO3.overlaps(r, boxes[j]), `${w}×${h} ${c}: boxes ${i} and ${j} overlap`);
        }
        for (const cell of b.cells) assert.ok(cell.y >= b.strip.y + b.strip.h, 'cards hang under the strip');
      }
      assert.ok(L.lanes.A.rect.y + L.lanes.A.rect.h <= L.lanes.B.rect.y, 'the circuits do not overlap');
    }
    assert.equal(GEO3.distLayout(343, 153).mode, 'compact');
    assert.equal(GEO3.distLayout(390, 263).mode, 'full');
  });

  it('L4: the N–PE bond is a box inside the source only; the conductors join real terminals', () => {
    assert.ok(GEO4.inside({ x: GEO4.BOND.x, y: GEO4.BOND.y }, GEO4.SOURCE) && GEO4.inside({ x: GEO4.BOND.x + GEO4.BOND.w, y: GEO4.BOND.y + GEO4.BOND.h }, GEO4.SOURCE));
    assert.ok(GEO4.BOND.x + GEO4.BOND.w < GEO4.DEVICE.x, 'never at the equipment');
    for (const c of ['L', 'N', 'PE'] as const) {
      assert.deepEqual(GEO4.WIRES[c][0], GEO4.SRC_TERM[c]);
      assert.deepEqual(GEO4.WIRES[c].at(-1), GEO4.DEV_TERM[c]);
    }
    assert.equal(GEO4.BREAKER.y + GEO4.BREAKER.h / 2, GEO4.ROW.L, 'the breaker / fuse sits on L');
  });
  it('L4: the fault path runs L → chassis → PE and ends IN THE SOURCE (never the soil); the normal path never uses PE', () => {
    const f = GEO4.faultPath();
    assert.ok(GEO4.inside(f.pts[0], GEO4.SOURCE) && GEO4.inside(f.pts.at(-1), GEO4.SOURCE), 'starts and ends in the source');
    assert.ok(f.pts.some((p: { x: number; y: number }) => p.x === GEO4.DEV_TERM.PE.x && p.y === GEO4.ROW.PE), 'through the PE bond on the chassis');
    assert.ok(f.pts.some((p: { x: number; y: number }) => p.x === GEO4.FAULT_AT.x), 'through the fault mark');
    const bottom = GEO4.DEVICE.y + GEO4.DEVICE.h;
    for (const p of f.pts) assert.ok(p.y <= bottom + 1e-6, 'nothing below the drawing’s ground line: no soil path');
    const n = GEO4.normalPath();
    assert.ok(GEO4.inside(n.pts[0], GEO4.SOURCE) && GEO4.inside(n.pts.at(-1), GEO4.SOURCE));
    assert.ok(!n.pts.some((p: { y: number }) => p.y === GEO4.ROW.PE), 'normal current never on PE');
    for (const path of [f, n]) for (const [a, b] of path.hide) assert.ok(Number.isFinite(a) && Number.isFinite(b) && a < b, 'a hidden span is real');
  });
  it('L4: each case draws what the engine says', () => {
    const pic = (c: string) => M4.pictureFor(FAULT.evaluateFaultScenario(c));
    assert.deepEqual(
      FAULT.FAULT_CASES.map((c: string) => [c, pic(c).pe, pic(c).faultArrows, pic(c).stopWork, pic(c).device]),
      [
        ['normal', 'intact', false, false, 'class1'],
        ['fault_pe', 'intact', true, false, 'class1'],
        ['pe_missing', 'broken', false, true, 'class1'],
        ['class2', 'none', false, false, 'class2'],
      ],
    );
    assert.deepEqual(M4.CASE_OPTIONS.map((o: { id: string }) => o.id), FAULT.FAULT_CASES);
    const note = LESSON_04.interaction.controls[0].note;
    for (const o of M4.CASE_OPTIONS) assert.ok(note.includes(o.label), `the CASE key's ${o.label} is the data's word`);
    assert.ok(GEO4.PE_BREAK.a > GEO4.SRC_TERM.PE.x && GEO4.PE_BREAK.b < GEO4.DEV_TERM.PE.x);
  });
  it('L4: no touch simulation and no ground-defeat control: one read-only CASE key, no toggle', () => {
    const s = code(FILES.l04[0]);
    const dock = s.slice(s.indexOf('const params: DockParam[]'), s.indexOf('const walkState'));
    assert.equal((dock.match(/kind: '/g) ?? []).length, 1);
    assert.match(s, /kind: 'options',\s*id: 'case'/);
    assert.doesNotMatch(s + code(FILES.l04[1]), /\b(touch|shock)\b.*\d/i);
  });

  it('L6: the traces are the engine’s on one 10 ms time base: two cycles of 200 Hz; matched noise cancels exactly', () => {
    assert.equal(M6.CYCLES, 2);
    assert.equal(M6.WINDOW_MS, 10);
    const t = M6.tracesFor(100, 0, 'differential');
    const ref = DIFF.differentialSignal(DIFF.sineTrace(M6.SAMPLES, 2), DIFF.noiseTrace(M6.SAMPLES, 1, M6.NOISE_SEED), 0, 'differential');
    assert.deepEqual(t.vPlus, ref.vPlus);
    assert.deepEqual(t.out, t.s, 'out = s exactly');
    for (let i = 0; i < M6.SAMPLES; i++) assert.ok(Math.abs(t.vPlus[i]) <= M6.FULL_SCALE && Math.abs(t.vMinus[i]) <= M6.FULL_SCALE);
    const worst = M6.tracesFor(100, 10, 'impedance_balanced');
    for (const v of worst.vPlus) assert.ok(Math.abs(v) <= M6.FULL_SCALE, 'never clips');
    for (const p of [GEO6.PANEL_VM, GEO6.PANEL_OUT]) {
      assert.equal(p.x, GEO6.PANEL_VP.x);
      assert.equal(p.w, GEO6.PANEL_VP.w);
    }
    const d = GEO6.tracePathD(GEO6.PANEL_OUT, t.out, M6.FULL_SCALE);
    assert.equal((d.match(/[ML]/g) ?? []).length, M6.SAMPLES);
    assert.deepEqual(GEO6.ticks(10, 2).map((k: { ms: number }) => k.ms), [0, 2, 4, 6, 8, 10]);
  });
  it('L6: the XLR face says which side is viewed; pins 1–3 inside the insert, the shell separate from pin 1', () => {
    assert.equal(M6.XLR_VIEW, 'MALE · PIN SIDE');
    assert.deepEqual(M6.XLR_PINS.map((p: { pin: number }) => p.pin), [1, 2, 3]);
    for (const p of M6.XLR_PINS) {
      const c = GEO6.xlrPin(p.x, p.y);
      assert.ok(Math.hypot(c.x - GEO6.XLR.cx, c.y - GEO6.XLR.cy) + GEO6.XLR_PIN_R < GEO6.XLR.r - 4, `pin ${p.pin} inside the insert`);
    }
    assert.match(code(FILES.l06[1]), />\s*SHELL\s*</);
    // wires are labeled with words, not color alone
    for (const w of ['V+ · XLR PIN 2 / TRS TIP', 'V− · XLR PIN 3 / TRS RING', 'TIP', 'RING', 'SLEEVE', 'SHIELD']) assert.ok(code(FILES.l06[1]).includes(w), w);
  });
  it('L6: MISMATCH is LOCKED with its reason on an UNBALANCED line (D75: no silent fader)', () => {
    const s = code(FILES.l06[0]);
    assert.match(s, /\.\.\.\(unbal \? \{ locked: MISMATCH_LOCKED \} : null\)/);
    const t = M6.tracesFor(100, 0, 'unbalanced');
    assert.deepEqual(t.out, M6.tracesFor(100, 10, 'unbalanced').out, 'it really has no effect there');
  });
});

describe('8. the walks', () => {
  const cases = [
    { L: LESSON_03, nn: '03', W: W3, walk: W3.lesson03Walk(LESSON_03), anchor: W3.ge03Anchor, RACK: W3.GE03_RACK_ANCHORS, PAGE: W3.GE03_PAGE_ANCHORS, files: FILES.l03 },
    { L: LESSON_04, nn: '04', W: W4, walk: W4.lesson04Walk(LESSON_04), anchor: W4.ge04Anchor, RACK: W4.GE04_RACK_ANCHORS, PAGE: W4.GE04_PAGE_ANCHORS, files: FILES.l04 },
    { L: LESSON_06, nn: '06', W: W6, walk: W6.lesson06Walk(LESSON_06), anchor: W6.ge06Anchor, RACK: W6.GE06_RACK_ANCHORS, PAGE: W6.GE06_PAGE_ANCHORS, files: FILES.l06 },
  ];
  for (const c of cases) {
    const pageSrc = code(c.files[0]) + code(c.files[1]) + code(`${P}pages/lessonPartsA.tsx`);
    it(`L${c.nn}: every lesson anchor resolves — a dock key / lane / the readouts, or a WalkAnchor on the page`, () => {
      const all = [...c.L.tour.flatMap((t: { anchor: string | string[] }) => [t.anchor].flat()), ...c.L.walkthrough.flatMap((s: { anchor: string | string[] }) => [s.anchor].flat())];
      for (const a of all) {
        const r = c.anchor(a);
        if (r !== a) {
          assert.ok(Object.values(c.RACK).includes(r), `${a} → ${r}`);
          const id = /^(key|lane):(.+)$/.exec(r)?.[2];
          if (id) assert.match(pageSrc, new RegExp(`id: '${id}'`), `${r} is a dock control on the page`);
          continue;
        }
        assert.ok((c.PAGE as readonly string[]).includes(a), `${a} is not a page anchor`);
        assert.ok(pageSrc.includes(`id="${a}"`) || pageSrc.includes(`anchor="${a}"`), `${a} is not wrapped in a WalkAnchor on the page`);
      }
      for (const id of c.L.introduces) assert.ok(c.walk.introduces.includes(c.anchor(`ge.${c.nn}.${id}`)));
    });
    it(`L${c.nn}: step ids are the lesson’s stable ids; every rule-step has a done rule`, () => {
      assert.deepEqual(c.walk.steps.map((s: { id: string }) => s.id), c.L.walkthrough.map((s: { id: string }) => `ge.${c.nn}.${s.id}`));
      assert.equal(c.walk.steps.filter((s: { done?: unknown }) => s.done).length, c.L.walkthrough.filter((s: { target?: unknown }) => s.target).length);
    });
    it(`L${c.nn}: a card or step whose words say tap / pick / switch / open lists its tap targets`, () => {
      // The finished guide (pages/groundingGuides.ts) is what the page shows: its finish adds the targets the builder cannot infer.
      const fin = GROUNDING_WALKS[Number(c.nn)];
      for (const t of fin.tour) if (TAP_WORDS.test(t.line)) assert.ok(t.tapTargets?.length, `tour ${t.id}`);
      for (const s of fin.steps) if (TAP_WORDS.test(s.do)) assert.ok(s.tapTargets?.length, `step ${s.id}`);
    });
    it(`L${c.nn}: no step marked showMe: false can be "shown" with the page’s setters`, () => {
      const P0 = code(c.files[0]);
      const block = P0.slice(P0.indexOf('const walkSetters'), P0.indexOf('const walk: WalkBinding'));
      const setters = Object.fromEntries([...block.matchAll(/^\s+(\w+): \{ set:/gm)].map((m) => [m[1], {}]));
      c.L.walkthrough.forEach((s: { showMe?: false }, i: number) => {
        const done = c.walk.steps[i].done;
        if (s.showMe === false && done) assert.equal(ruleShowable(done, setters), false, c.walk.steps[i].id);
      });
    });
  }
  it('L3: the done rules name real controls and reachable values; the start leaves every step to do', () => {
    const steps = W3.lesson03Walk(LESSON_03).steps.map((s: { done?: Record<string, unknown> }) => s.done);
    assert.deepEqual(steps, [
      { state: 'state', eq: 'all_on_a' },
      { state: 'state', eq: 'split' },
      { param: 'strip_b', eq: 15 },
      { param: 'upstream', eq: 'unknown' },
    ]);
    assert.deepEqual(M3.START.placing.placements, {});
    assert.equal(M3.START.stripB, '20');
    assert.equal(M3.START.upstream, 'verified');
    assert.match(code(FILES.l03[0]), /useWalkState\(\{ state: stateId \?\? undefined, circuit: placing\.circuit, strip_b: Number\(stripB\), upstream, picks \}\)/);
    // UPSTREAM UNKNOWN is the "stop and ask" view: no setter
    const P0 = code(FILES.l03[0]);
    assert.doesNotMatch(P0.slice(P0.indexOf('const walkSetters'), P0.indexOf('const walk: WalkBinding')), /\bupstream: \{/);
  });
  it('L4: every rule is a page-reported CASE; there is no setter; the start is not step 1’s case', () => {
    const steps = W4.lesson04Walk(LESSON_04).steps.map((s: { done?: Record<string, unknown> }) => s.done);
    assert.deepEqual(steps, FAULT.FAULT_CASES.map((c: string) => ({ state: 'case', eq: c })));
    assert.notEqual(M4.START_CASE, 'normal');
    assert.match(code(FILES.l04[0]), /useWalkState\(\{ case: caseId, picks \}\)/);
    assert.match(code(FILES.l04[0]), /useMemo<WalkSetters>\(\(\) => \(\{\}\), \[\]\)/);
  });
  it('L6: the done rules name real controls and reachable values; the start leaves every step to do', () => {
    const steps = W6.lesson06Walk(LESSON_06).steps.map((s: { done?: Record<string, unknown> }) => s.done);
    assert.deepEqual(steps, [
      { param: 'noise', eq: 100 },
      { param: 'mismatch', eq: 5 },
      { param: 'source', eq: 'impedance_balanced' },
      { state: 'job', eq: 'job_guitar' },
    ]);
    assert.ok(M6.NOISE_STEPS.includes(100) && M6.MISMATCH_STEPS.includes(5));
    assert.notEqual(M6.START.noise, 100);
    assert.notEqual(M6.START.mismatch, 5);
    assert.notEqual(M6.START.source, 'impedance_balanced');
    assert.match(code(FILES.l06[0]), /useWalkState\(\{ noise, mismatch, source, job: jobDone\(job\) \? job : undefined, picks \}\)/);
    const P0 = code(FILES.l06[0]);
    assert.doesNotMatch(P0.slice(P0.indexOf('const walkSetters'), P0.indexOf('const walk: WalkBinding')), /\bjob: \{/);
  });
});

describe('9. motion and legibility', () => {
  it('motion only through useDecorativeMotion, and its gates are read outside the Skia canvas', () => {
    const s = code(`${P}art/faultPaths/scene.tsx`);
    const fnBody = (name: string) => {
      const i = s.indexOf(`function ${name}(`);
      const j = s.indexOf('\nfunction ', i + 10);
      return s.slice(i, j < 0 ? undefined : j);
    };
    assert.match(fnBody('FaultPathsStage'), /useDecorativeMotion\(\)/);
    assert.match(fnBody('FaultPathsStage'), /useIsFocused\(\)/);
    for (const inside of ['FlowArrows', 'FlowArrow', 'SourceBox', 'Conductors', 'ChassisDevice', 'Class2Device', 'SignalPanel', 'Swatch']) {
      assert.doesNotMatch(fnBody(inside), /useDecorativeMotion|useIsFocused/, `${inside} draws inside the canvas`);
    }
    for (const f of [`${P}art/distribution/scene.tsx`, `${P}art/balanced/scene.tsx`]) {
      assert.doesNotMatch(code(f), /withRepeat|withTiming|setInterval|useIsFocused/, `${f} is static`);
    }
  });
  it('no text under 9 pt in the group’s files', () => {
    for (const f of MY_TSX) {
      const s = code(f);
      for (const m of s.matchAll(/fontSize:\s*([\d.]+)(?![\d.]|\s*\*)/g)) assert.ok(Number(m[1]) >= 9, `${f}: fontSize ${m[1]}`);
      for (const m of s.matchAll(/(?:fs|fontSize)=?\{?\s*:?\s*([\d.]+)\s*\*\s*(?:ts|k|L\.k)\b/g)) assert.ok(Number(m[1]) >= 9, `${f}: ${m[1]} × scale`);
      for (const m of s.matchAll(/fitValue\(([\d.]+)/g)) assert.ok(Number(m[1]) >= 9, `${f}: fitValue(${m[1]})`);
    }
  });
});
