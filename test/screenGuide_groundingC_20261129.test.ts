/**
 * Grounding & Electrical Fundamentals — page group C (Lessons 2, 5, 9, 11, 12
 * and the capstone, Phase 4, 2026-11-29) — receipts.
 *
 *   1. every group C page has a complete guide (five sections, 1–5 bullets,
 *      TRY THIS 2–3, the intro within its word caps) and fits its budgets;
 *   2. house copy rules in the guides and the page chrome: knowledge not
 *      skills, no "N of total", "suggest" not "recommend", no build notes,
 *      nothing called "safe", no standards names, American spelling, never
 *      "quiz", no "Show me";
 *   3. the guide quotes the screen's REAL names (in the guide AND in the page
 *      source, the drawing or the data), and the routing engine's own words;
 *   4. every drawing carries its KEY: one swatch per figure.key line, the page
 *      hands the lesson's own figure.key to it, and the key sits in the frame;
 *      no text under 9 pt; the stage plan's lanes never cross each other;
 *   5. the walk: every lesson anchor is registered by the page's layout, every
 *      done rule names a real card or 'card' and a value it can reach (the
 *      right answer), tap targets are registered spots, and no page hands the
 *      walk a setter (no "Show me" on any card choice);
 *   6. wiring: group C lists exactly its six pages, each self-marking, none a
 *      Rack Unit; the page-index rule matches the lab screen's sort; Lesson
 *      11's shock card keeps its other choices closed until the stop choice;
 *   7. the capstone: scored by the engine, fixed order, the disclaimer before
 *      and after, a pass marks the page through recordCapstonePass, retakes
 *      clear only the attempt, and every wrong item can link to its lesson.
 */
// wording updated 2026-12-24, text audit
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
const GP = 'src/screens/lab/grounding/';
const { GROUNDING_SCREEN_GUIDES_C } = await import(`${G}groundingScreenGuidesC.ts`);
const { LESSON_02 } = await import(`${G}data/lesson02.ts`);
const { LESSON_05 } = await import(`${G}data/lesson05.ts`);
const { LESSON_09 } = await import(`${G}data/lesson09.ts`);
const { LESSON_11 } = await import(`${G}data/lesson11.ts`);
const { LESSON_12 } = await import(`${G}data/lesson12.ts`);
const { CAPSTONE, CAPSTONE_DISCLAIMER } = await import(`${G}data/capstone.ts`);
const { GROUNDING_LESSONS } = await import(`${G}data/index.ts`);
const W = await import(`${G}pages/cardWalk.ts`);
const R = await import(`${G}engine/evaluateRouting.ts`);
const { evaluateCapstone, recordCapstonePass } = await import(`${G}engine/evaluateCapstone.ts`);
const ART = {
  connectors: await import(`${G}art/connectors/geometry.ts`),
  protection: await import(`${G}art/protection/geometry.ts`),
  stagePlan: await import(`${G}art/stagePlan/geometry.ts`),
  faultTree: await import(`${G}art/faultTree/geometry.ts`),
  jobTimeline: await import(`${G}art/jobTimeline/geometry.ts`),
};
const { SCREEN_GUIDE_SECTIONS, SCREEN_GUIDE_BUDGET, SCREEN_INTRO_WORDS } = await import('../src/features/lab/screenGuide/types.ts');

type Guide = Record<string, string[]> & { intro?: { learning: string; start: string } };
type Lesson = typeof LESSON_02;
const GUIDES = GROUNDING_SCREEN_GUIDES_C as Record<string, Guide>;
const SECTION_KEYS: string[] = SCREEN_GUIDE_SECTIONS.map((s: { key: string }) => s.key);
const textOf = (gd: Guide) => SECTION_KEYS.map((k) => gd[k].join('\n')).join('\n');
const allText = (gd: Guide) => `${gd.intro?.learning ?? ''}\n${gd.intro?.start ?? ''}\n${textOf(gd)}`;

/** Each card lesson: its data, layout, page file, drawing and guide key. */
const LESSONS: { L: Lesson; layout: any; page: string; art: keyof typeof ART; guide: string }[] = [
  { L: LESSON_02, layout: W.L02_LAYOUT, page: 'Lesson02Page', art: 'connectors', guide: 'l02_sources_ratings' },
  { L: LESSON_05, layout: W.L05_LAYOUT, page: 'Lesson05Page', art: 'protection', guide: 'l05_faults_protection' },
  { L: LESSON_09, layout: W.L09_LAYOUT, page: 'Lesson09Page', art: 'stagePlan', guide: 'l09_routing' },
  { L: LESSON_11, layout: W.L11_LAYOUT, page: 'Lesson11Page', art: 'faultTree', guide: 'l11_troubleshooting' },
  { L: LESSON_12, layout: W.L12_LAYOUT, page: 'Lesson12Page', art: 'jobTimeline', guide: 'l12_safe_operation' },
];

const PAGE_FILES = [...LESSONS.map((x) => `${GP}pages/${x.page}.tsx`), `${GP}pages/CapstonePage.tsx`, `${GP}pages/DecisionCards.tsx`];
const ART_FILES = Object.keys(ART).flatMap((a) => [`${GP}art/${a}/geometry.ts`, `${GP}art/${a}/scene.tsx`]);
const MY_FILES = [...PAGE_FILES, ...ART_FILES, `${GP}pages/cardWalk.ts`, `${GP}pages/groupC.ts`, `${GP}art/figureKey/types.ts`, `${GP}groundingScreenGuidesC.ts`];

describe('1. every group C page has a complete guide', () => {
  it('exactly the six group C pages have one', () => {
    assert.deepEqual(Object.keys(GUIDES).sort(), ['capstone', 'l02_sources_ratings', 'l05_faults_protection', 'l09_routing', 'l11_troubleshooting', 'l12_safe_operation']);
  });
  for (const [id, gd] of Object.entries(GUIDES)) {
    it(`${id}: five sections, 1–5 bullets; TRY THIS 2–3; the intro within its word caps; every step within budget`, () => {
      assert.deepEqual(Object.keys(gd).filter((k) => k !== 'intro').sort(), [...SECTION_KEYS].sort());
      for (const k of SECTION_KEYS) {
        assert.ok(Array.isArray(gd[k]) && gd[k].length >= 1 && gd[k].length <= 5, `${id}.${k}: 1–5 bullets`);
        for (const line of gd[k]) assert.ok(line.trim().length > 10, `${id}.${k}: a blank bullet`);
      }
      assert.ok(gd.tryThis.length >= 2 && gd.tryThis.length <= 3);
      assert.ok(gd.intro);
      assert.ok(gd.intro.learning.trim().split(/\s+/).length <= SCREEN_INTRO_WORDS.learning, 'intro.learning over 30 words');
      assert.ok(gd.intro.start.trim().split(/\s+/).length <= SCREEN_INTRO_WORDS.start, 'intro.start over 40 words');
      for (const s of SCREEN_GUIDE_SECTIONS as readonly { key: string; place: string }[]) {
        if (s.place === 'strip') {
          for (const item of gd.tryThis) assert.ok(item.length <= SCREEN_GUIDE_BUDGET.tryItem, `${id}.tryThis ${item.length}`);
          continue;
        }
        const n = gd[s.key].join(' ').length;
        assert.ok(n <= (s.place === 'high' ? SCREEN_GUIDE_BUDGET.high : SCREEN_GUIDE_BUDGET.low), `${id}.${s.key}: ${n}`);
      }
    });
  }
});

describe('2. house copy rules', () => {
  for (const [id, gd] of Object.entries(GUIDES)) {
    it(`${id}: the guide`, () => {
      const t = allText(gd);
      assert.doesNotMatch(t, /\byou(’|')?ll (master|build|mix|be able)|\bmaster(y)?\b|\byou will learn to\b|\byou can now\b/i, 'claims a skill');
      assert.doesNotMatch(t, /\b\d+\s+of\s+\d+\b/i, 'an "N of total"');
      assert.doesNotMatch(t, /\brecommend/i);
      assert.doesNotMatch(t, /\b(TODO|FIXME|placeholder|walkthrough|phase \d|owner 20\d\d)\b/i, 'a build note');
      assert.doesNotMatch(t, /\bsafe(ly|ty)?\b/i, 'nothing is called "safe" (D7)');
      assert.doesNotMatch(t, /\b(AES\d+|NEC|OSHA|IEC 6\d+)\b/, 'a standard name (D6)');
      assert.doesNotMatch(t, /\b(colour|centre|grey|behaviour|metre|practise)\b/i, 'British spelling');
      assert.doesNotMatch(t, /\bquiz/i, 'never a quiz');
    });
  }
  it('the page chrome and drawings: no "quiz", no "Show me", no "safe" verdict, no "N of total", no standards names', () => {
    for (const f of MY_FILES) {
      const strings = [...code(f).matchAll(/'([^'\n]*)'|`([^`]*)`|>([^<>{}\n]+)</g)].map((m) => m[1] ?? m[2] ?? m[3]).join('\n');
      assert.doesNotMatch(strings, /\bquiz/i, `${f}: "quiz"`);
      assert.doesNotMatch(strings, /show me/i, `${f}: "Show me"`);
      assert.doesNotMatch(strings, /\bsafe\b/i, `${f}: "safe"`);
      assert.doesNotMatch(strings, /\b\d+\s+of\s+\d+\b/, `${f}: an "N of total"`);
      assert.doesNotMatch(strings, /\b(AES\d+|NEC|OSHA|IEC 6\d+)\b/, `${f}: a standard name`);
    }
  });
});

describe('3. the guides quote the real names', () => {
  const SRC = [...PAGE_FILES, ...ART_FILES, `${GP}pages/cardWalk.ts`, `${GP}engine/evaluateRouting.ts`, ...LESSONS.map((x) => `${GP}data/${x.L.id === 'l02_sources_ratings' ? 'lesson02' : `lesson${String(x.L.num).padStart(2, '0')}`}.ts`), `${GP}data/capstone.ts`].map(code).join('\n');
  const NAMES: Record<string, string[]> = {
    l02_sources_ratings: ['THE DRAWING', 'KEY', 'TRY IT', 'STOP-WORK DECISION', 'STOP WORK', 'QUICK CHECKS', 'NEMA 5-15', 'IEC C13 / C14', 'Class II', 'Supply A', '12 V DC device: pick the supply', '120 V-only amplifier at a 230 V venue'],
    l05_faults_protection: ['THE DRAWING', 'INSPECTION CARDS', 'MATCH THE PROTECTION', 'KEEP', 'REMOVE', 'ESCALATE', 'LEAKAGE PATH', 'a difference between the current going out and the current coming back', 'STOP-WORK DECISION', 'STOP WORK', 'QUICK CHECKS', 'Exposed conductors, still plugged in', 'Match the protection: line touches neutral', 'GFCI / RCD'],
    l09_routing: ['ROUTES', 'RISK LABEL', 'LIGHTING FEEDER', 'POWER TRAY', 'POWER REEL', 'DI', 'WHAT THE ROUTING MODEL SAYS', 'LOWER RISK', 'HIGHER RISK', 'A HEAT ISSUE, NOT NOISE', 'ESCALATE: NO ALLOWED ROUTE', 'QUICK CHECKS', 'No allowed route'],
    l11_troubleshooting: ['THE DRAWING', 'HAZARD CHECK', 'STOP WORK', 'EVIDENCE', 'ONE-VARIABLE TEST', 'VERIFY AND DOCUMENT', 'CASES', 'STOP-WORK DECISION', 'Singer reports a shock from the mic', 'Buzz with the laptop on its charger', 'QUICK CHECKS'],
    l12_safe_operation: ['THE DRAWING', '1 BEFORE', '2 DURING', '3 SHUTDOWN', 'EMERGENCY', 'REPORT · SIX PARTS', 'JOB AND SCENARIO CARDS', 'THE SITUATION', 'STOP-WORK DECISION', 'STOP WORK', 'QUICK CHECKS', 'Before the show: the power plan', 'Emergency: possible contact with live gear', 'The report'],
    capstone: ['HOW IT COUNTS', 'THE THREE PRODUCTIONS', 'THE DECISIONS', 'SUBMIT MY DECISIONS', 'TAKE IT AGAIN', 'YOUR RESULT', 'TO REVIEW', 'STOP-WORK DECISION', 'Studio B', 'Riverside Summer Stage', 'Hillside Community Hall'],
  };
  it('a name list for every guide', () => assert.deepEqual(Object.keys(NAMES).sort(), Object.keys(GUIDES).sort()));
  for (const [id, names] of Object.entries(NAMES)) {
    it(`${id}: every pinned name is on the screen AND in the guide`, () => {
      const gt = allText(GUIDES[id]);
      for (const n of names) {
        const onScreen = SRC.includes(n) || (n.endsWith(' BEFORE') || n.endsWith(' DURING') || n.endsWith(' SHUTDOWN'));
        assert.ok(onScreen, `"${n}" is not in the page source, drawing or data`);
        assert.ok(gt.includes(n), `the guide never names "${n}"`);
      }
    });
  }
  it('the timeline column heads are "1 BEFORE", "2 DURING", "3 SHUTDOWN"', () => {
    const heads = ART.jobTimeline.COLUMNS.map((c: { n: string; title: string }) => `${c.n} ${c.title}`);
    assert.deepEqual(heads, ['1 BEFORE', '2 DURING', '3 SHUTDOWN']);
  });
  it('the risk words the Lesson 9 guide quotes are what the routing engine gives', () => {
    const risk = (id: string) => {
      const r = R.evaluateRouting(R.L09_ROUTES[id]);
      return r.result === 'risk' ? R.RISK_LABEL[r.risk] : r.result;
    };
    assert.equal(risk('l09_card_parallel'), 'HIGHER RISK');
    assert.equal(risk('l09_card_separate'), 'LOWER RISK');
    assert.equal(risk('l09_card_crossing'), 'LOWER RISK');
    assert.equal(risk('l09_card_transformer'), 'HIGHER RISK');
    assert.equal(risk('l09_card_no_route'), 'escalate');
    assert.equal(R.evaluateRouting(R.L09_ROUTES.l09_card_reel).notes.length, 1, 'the reel card carries the heat note');
    assert.match(GUIDES.l09_routing.tryThis[0], /HIGHER RISK to LOWER RISK/);
    // every card on the plan has a model input (or the balance options)
    for (const c of LESSON_09.interaction.cards) assert.ok(R.lesson09CardId(c.id) === c.id || c.id === 'l09_card_balance', c.id);
  });
});

describe('4. every drawing carries its KEY', () => {
  for (const x of LESSONS) {
    it(`${x.L.id}: one swatch per figure.key line; the page hands over the lesson’s own key`, () => {
      assert.equal(ART[x.art].KEY_SWATCHES.length, x.L.figure.key.length);
      assert.match(code(`${GP}pages/${x.page}.tsx`), /keyItems=\{L\.figure\.key\}/);
      assert.match(code(`${GP}art/${x.art}/scene.tsx`), new RegExp(`keyAnchor="${x.layout.key.replace(/\./g, '\\.')}"`));
      assert.match(code(`${GP}art/${x.art}/scene.tsx`), new RegExp(`figureAnchor="${x.layout.figure.replace(/\./g, '\\.')}"`));
    });
  }
  it('the KEY sits inside the drawing’s frame (FigureCanvas draws the KeyPanel in the same View)', () => {
    const D = code(`${GP}pages/DecisionCards.tsx`);
    const fc = D.slice(D.indexOf('export function FigureCanvas'), D.indexOf('export function KeyPanel'));
    assert.match(fc, /<View style=\{styles\.figure\}>[\s\S]*<Canvas[\s\S]*<KeyPanel items=\{keyItems\} swatches=\{swatches\} \/>[\s\S]*<\/View>/);
  });
  it('no text under 9 pt: every drawing label, every style in the group C files', () => {
    for (const a of Object.values(ART)) for (const l of a.LABELS as { fs?: number; text: string }[]) assert.ok((l.fs ?? 10) >= 9, `${l.text}: ${l.fs}`);
    assert.match(code(`${GP}pages/DecisionCards.tsx`), /export const figFont = \(fs: number, k: number\) => Math\.max\(MIN_PT, fs \* k\)/);
    for (const f of MY_FILES) for (const m of code(f).matchAll(/fontSize:\s*([\d.]+)/g)) assert.ok(Number(m[1]) >= 9, `${f}: fontSize ${m[1]}`);
  });
  it('no person is drawn (D10) and no hands: the drawings have no figure parts', () => {
    for (const f of ART_FILES) assert.doesNotMatch(code(f), /PlayerFigure|FigureHead|\bhand\b|\barm\b/i, f);
  });
  it('the stage plan: every lane is its own — no two signal lanes cross or touch', () => {
    const SP = ART.stagePlan;
    const lanes: { id: string; pts: { x: number; y: number }[] }[] = [
      ...SP.ROUTES.map((r: { letter: string; d: string }) => ({ id: r.letter, pts: SP.lanePoints(r.d) })),
      { id: 'balanced', pts: SP.lanePoints(SP.BALANCED) },
      { id: 'unbalanced', pts: SP.lanePoints(SP.UNBALANCED) },
    ];
    type P = { x: number; y: number };
    const segs = (pts: P[]) => pts.slice(1).map((p, i) => [pts[i], p] as const);
    const meet = (a: readonly [P, P], b: readonly [P, P]) => {
      const [ax0, ax1] = [Math.min(a[0].x, a[1].x), Math.max(a[0].x, a[1].x)];
      const [ay0, ay1] = [Math.min(a[0].y, a[1].y), Math.max(a[0].y, a[1].y)];
      const [bx0, bx1] = [Math.min(b[0].x, b[1].x), Math.max(b[0].x, b[1].x)];
      const [by0, by1] = [Math.min(b[0].y, b[1].y), Math.max(b[0].y, b[1].y)];
      return ax0 <= bx1 && bx0 <= ax1 && ay0 <= by1 && by0 <= ay1;
    };
    for (let i = 0; i < lanes.length; i++)
      for (let j = i + 1; j < lanes.length; j++)
        for (const s of segs(lanes[i].pts)) for (const t of segs(lanes[j].pts)) assert.ok(!meet(s, t), `${lanes[i].id} meets ${lanes[j].id}`);
    // route C crosses the feeder once; route A runs beside it without crossing
    const feederY = 128;
    const crossesFeeder = (pts: P[]) => segs(pts).filter(([p, q]) => p.x === q.x && Math.min(p.y, q.y) < feederY && Math.max(p.y, q.y) > feederY && p.x > 96 && p.x < 324).length;
    assert.equal(crossesFeeder(SP.lanePoints(SP.ROUTES[2].d)), 1, 'C: one crossing');
    assert.equal(crossesFeeder(SP.lanePoints(SP.ROUTES[0].d)), 0, 'A: no crossing');
    assert.equal(crossesFeeder(SP.lanePoints(SP.ROUTES[1].d)), 0, 'B: no crossing');
  });
  it('Lesson 2: the plug face is drawn ground-down with the narrow L blade left and the wide N blade right', () => {
    const N = ART.connectors.NEMA;
    assert.ok(N.bladeL.cx < N.ground.cx && N.bladeN.cx > N.ground.cx);
    assert.ok(N.bladeL.len < N.bladeN.len, 'L is the narrow blade');
    assert.ok(N.ground.cy > N.bladeL.cy, 'ground pin below');
  });
});

describe('5. the walk', () => {
  for (const x of LESSONS) {
    const walk = W.cardLessonWalk(x.L, x.layout, W.TOUR_TITLES_C[x.L.num]);
    const reg: Set<string> = W.registeredAnchors(x.L, x.layout);
    it(`${x.L.id}: every lesson anchor (tour, steps, introduces) is registered by the page layout`, () => {
      const all = [
        ...x.L.tour.flatMap((t: { anchor: string | string[] }) => [t.anchor].flat()),
        ...x.L.walkthrough.flatMap((s: { anchor: string | string[] }) => [s.anchor].flat()),
        ...x.L.introduces.map((i: string) => `ge.${W.nn(x.L.num)}.${i}`),
      ];
      for (const a of all) assert.ok(reg.has(a), `${a} is not registered`);
      for (const t of walk.tour) assert.ok(W.TOUR_TITLES_C[x.L.num][t.id.split('.').pop()!], `${t.id}: a title`);
    });
    it(`${x.L.id}: every done rule names a real card (or 'card') and the right answer / a real card id`, () => {
      const cards = x.L.interaction.cards as { id: string; correctId: string; choices: { id: string }[] }[];
      const ruled = walk.steps.filter((s: { done?: unknown }) => s.done);
      assert.equal(ruled.length, x.L.walkthrough.filter((s: { target?: unknown }) => s.target).length);
      for (const s of ruled) {
        const r = s.done as { state?: string; param?: string; eq: string };
        if (r.state === 'card') {
          assert.equal(x.layout.mode, 'pick', `${s.id}: a 'card' rule on a stack page`);
          assert.ok(cards.some((c) => c.id === r.eq), `${s.id}: ${r.eq} is not a card`);
        } else {
          const c = cards.find((k) => k.id === r.param);
          assert.ok(c, `${s.id}: ${r.param} is not a card`);
          assert.equal(r.eq, c!.correctId, `${s.id}: the target is the card's right answer`);
        }
      }
      for (const s of walk.steps) for (const t of s.tapTargets ?? []) assert.ok(reg.has(t), `${s.id}: tap target ${t} not registered`);
      assert.deepEqual(walk.steps.map((s: { id: string }) => s.id), x.L.walkthrough.map((s: { id: string }) => `ge.${W.nn(x.L.num)}.${s.id}`));
    });
    it(`${x.L.id}: the page reports what the rules read, and hands the walk no setters`, () => {
      const P = code(`${GP}pages/${x.page}.tsx`);
      assert.match(P, /const NO_SETTERS: WalkSetters = \{\};/);
      assert.match(P, /setters: NO_SETTERS/);
      // …plus a count of the taps (`opens` / `picks`), so a tap on a card already open or already answered is a
      // change the guide sees (audit pass 2, 2026-12-14, S2-001 / S2-002).
      if (x.layout.mode === 'pick') assert.match(P, /useWalkState\(\{ card: openId, opens \}\)/);
      else assert.match(P, /useWalkState\(\{ \.\.\.Object\.fromEntries\(CARDS\.map\(\(c\) => \[c\.id, cardWalkValue\(c, answers\[c\.id\]\)\]\)\), picks \}\)/);
      assert.match(P, /<CardLessonFrame\s+lesson=\{L\}\s+ctx=\{ctx\}\s+checksAnchor=\{L\d\d_LAYOUT\.checks\}/);
    });
  }
  it('stack layouts cover every card exactly once', () => {
    for (const x of LESSONS.filter((y) => y.layout.mode === 'stack')) {
      const ids = x.layout.groups.flatMap((g: { cardIds: string[] }) => g.cardIds);
      assert.deepEqual([...ids].sort(), x.L.interaction.cards.map((c: { id: string }) => c.id).sort());
    }
  });
  it('a stack card’s walk value is its right answer once picked, else its last pick', () => {
    const c = LESSON_02.interaction.cards[1];
    assert.equal(W.cardWalkValue(c, undefined), undefined);
    assert.equal(W.cardWalkValue(c, ['a_adapter']), 'a_adapter');
    assert.equal(W.cardWalkValue(c, ['b_reject', 'a_adapter']), 'b_reject');
  });
});

describe('6. wiring and the stop rules', () => {
  const C = code(`${GP}pages/groupC.ts`);
  it('group C lists exactly its six pages, each self-marking with its guide, none a Rack Unit', () => {
    const nums = [...C.matchAll(/\{ num: (\w+), page: \{/g)].map((m) => m[1]);
    assert.deepEqual(nums, ['2', '5', '9', '11', '12', 'CAPSTONE_NUM']);
    assert.equal((C.match(/manualDone: true/g) ?? []).length, 6);
    assert.doesNotMatch(C, /rack: true/);
    for (const k of Object.keys(GUIDES)) assert.match(C, new RegExp(`guide: GROUNDING_SCREEN_GUIDES_C\\.${k}`));
    assert.match(code(`${GP}pages/CapstonePage.tsx`), /export const CAPSTONE_NUM = 13;/);
  });
  it('the page index follows the lab screen’s sort by lesson number', () => {
    assert.match(code(`${GP}GroundingElectricalLabScreen.tsx`), /\[LESSON_01_PAGE, \.\.\.GROUP_A_PAGES, \.\.\.GROUP_B_PAGES, \.\.\.GROUP_C_PAGES\]\s*\.sort\(\(a, b\) => a\.num - b\.num\)/);
    assert.match(C, /\[LESSON_01_NUM, \.\.\.GROUP_A_PAGES\.map\(\(g\) => g\.num\), \.\.\.GROUP_B_PAGES\.map\(\(g\) => g\.num\), \.\.\.GROUP_C_PAGES\.map\(\(g\) => g\.num\)\]/);
    assert.equal(W.pageIndexOf([1, 13, 2, 5, 9, 11, 12], 13), 6);
    assert.equal(W.pageIndexOf([1, 2, 5], 2), 1);
    assert.equal(W.pageIndexOf([1, 2, 5], 3), undefined);
  });
  it('Lesson 11: the shock card is the stop-first card; its right answer is the stop choice; the page wires it', () => {
    const shock = LESSON_11.interaction.cards.find((c: { id: string }) => c.id === W.L11_STOP_FIRST_CARD);
    assert.ok(shock && shock.critical);
    assert.equal(shock.correctId, 'a_stop');
    assert.match(code(`${GP}pages/Lesson11Page.tsx`), /stopFirstId=\{L11_STOP_FIRST_CARD\}/);
    const D = code(`${GP}pages/DecisionCards.tsx`);
    assert.match(D, /const closed = stopFirst && !right && !isRightChoice;/);
    assert.match(D, /onPress=\{closed \? undefined : \(\) => onPick\(c\.id\)\}/);
  });
  it('a critical card, and a wrong choice marked dangerous, get the stop-work styling and their reason', () => {
    const D = code(`${GP}pages/DecisionCards.tsx`);
    assert.match(D, /const stop = !isRightChoice && !c\.cautious && \(critical \|\| !!c\.dangerous\);/);
    assert.match(D, /STOP-WORK DECISION/);
    assert.match(D, /<Text style=\{styles\.stopText\}>\{whyInStopBox\(c\.why\)\}<\/Text>/);
  });
  it('the lesson marks itself done only when every quick check is right; no credit call yet', () => {
    const D = code(`${GP}pages/DecisionCards.tsx`);
    assert.match(D, /L\.checks\.every\(\(q\) => \(answers\[q\.id\] \?\? \[\]\)\.includes\(q\.correctId\)\)/);
    for (const f of MY_FILES) assert.doesNotMatch(code(f), /markLabUnit|labCompletion|Alert\.alert/, f);
  });
  it('glossary chips come only from the lesson’s own list; MORE DETAIL starts closed', () => {
    const D = code(`${GP}pages/DecisionCards.tsx`);
    assert.match(D, /<GlossaryChips names=\{L\.glossary\} \/>/);
    assert.match(D, /const \[open, setOpen\] = useState\(false\);/);
  });
});

describe('7. the capstone', () => {
  const P = code(`${GP}pages/CapstonePage.tsx`);
  it('scored by the engine; a pass marks the page through recordCapstonePass; nothing removes it', () => {
    assert.match(P, /const r = evaluateCapstone\(answers\);/);
    assert.match(P, /recordCapstonePass\(new Set\(ctx\.isDone \? \[CAPSTONE_UNIT\] : \[\]\), r\)/);
    assert.match(P, /if \(rec\.added && !ctx\.isDone\) ctx\.markDone\(\);/);
    const all = Object.fromEntries(CAPSTONE.map((i: { id: string; correctId: string }) => [i.id, i.correctId]));
    const pass = evaluateCapstone(all);
    assert.ok(pass.passed);
    assert.equal(recordCapstonePass(new Set(), pass).added, true);
    assert.equal(recordCapstonePass(new Set(['capstone_pass']), pass).added, false, 'a second pass adds nothing');
  });
  it('fixed order: the items and their choices render in data order, never shuffled', () => {
    assert.match(P, /\{CAPSTONE\.map\(\(item\) => \(/);
    assert.match(P, /\{item\.choices\.map\(\(c\) => \{/);
    assert.doesNotMatch(P, /Math\.random|shuffle|\.sort\(/);
  });
  it('the disclaimer shows before and after; no timer; retakes clear only the attempt', () => {
    assert.match(P, /<Text style=\{styles\.disclaimerText\}>\{CAPSTONE_DISCLAIMER\}<\/Text>/);
    assert.equal((P.match(/<Disclaimer \/>/g) ?? []).length, 2);
    assert.ok(CAPSTONE_DISCLAIMER.length > 40);
    assert.doesNotMatch(P, /setTimeout|setInterval|timer\s*=/i);
    const retake = P.slice(P.indexOf('const retake'), P.indexOf('const wrongItems'));
    assert.doesNotMatch(retake, /markDone|reset|isDone/);
  });
  it('an unanswered decision is named and nothing is scored', () => {
    assert.match(P, /const open = CAPSTONE\.filter\(\(i\) => !answers\[i\.id\]\)\.map\(\(i\) => i\.id\);/);
    assert.match(P, /Still open: \$\{missing\.join\(', '\)\}/);
  });
  it('every item’s lesson is a real lesson the review can name and link to', () => {
    const ids = new Set(GROUNDING_LESSONS.map((l: { id: string }) => l.id));
    for (const i of CAPSTONE as { id: string; lessonRef: string }[]) assert.ok(ids.has(i.lessonRef), `${i.id} → ${i.lessonRef}`);
    assert.match(P, /const idx = lesson \? lessonPage\?\.\(lesson\.num\) : undefined;/);
    assert.match(P, /ctx\.goTo\?\.\(idx\)/);
    assert.match(P, /\{item\.rationale\}/);
  });
});
