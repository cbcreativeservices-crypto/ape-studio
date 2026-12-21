/**
 * Pro Audio Safety Lab — page group A (the card lessons 1, 3, 4, 5, 6, 8;
 * owner build go 2026-12-01) — receipts.
 *
 *   1. every group A page has a complete guide (five sections, 1–5 bullets,
 *      TRY THIS 2–3, the intro within its word caps) and fits its budgets;
 *   2. house copy rules in the guides and in the page / drawing strings: knowledge
 *      not skills, no "N of total", "suggest" not "recommend", no build notes,
 *      nothing called "safe", no standards names, American spelling, never
 *      "quiz", no "Show me";
 *   3. the guide quotes the screen's REAL names (in the guide AND in the page
 *      source, the drawing or the data);
 *   4. every drawing carries its KEY (one swatch per figure.key line, the page
 *      hands over the lesson's own key, the key in the frame); no text under
 *      9 pt; no person parts and no hands; every person mark stands clear of
 *      the hazards; the drawings' own models (response strip, console state,
 *      masses, route check) read from the data;
 *   5. the walk: every lesson anchor is registered by the page's layout or its
 *      drawing, every done rule names a real card and its right answer, tap
 *      targets are registered, and the page hands the walk no setters;
 *   6. wiring: group A lists exactly its six pages, each self-marking with its
 *      guide, none a Rack Unit; the shared Grounding card pieces are reused;
 *      done needs every card AND every check; no sound, no motion, no credit
 *      call, no raw Alert.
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

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('.') && !/\.[cm]?[jt]sx?$/.test(specifier)) {
      const candidate = new URL(specifier + '.ts', context.parentURL);
      if (existsSync(fileURLToPath(candidate))) return { url: candidate.href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const S = '../src/screens/lab/safety/';
const SP = 'src/screens/lab/safety/';
const { SAFETY_SCREEN_GUIDES_A } = await import(`${S}safetyScreenGuidesA.ts`);
const { SAFETY_LESSON_01 } = await import(`${S}data/lesson01.ts`);
const { SAFETY_LESSON_03 } = await import(`${S}data/lesson03.ts`);
const { SAFETY_LESSON_04 } = await import(`${S}data/lesson04.ts`);
const { SAFETY_LESSON_05 } = await import(`${S}data/lesson05.ts`);
const { SAFETY_LESSON_06 } = await import(`${S}data/lesson06.ts`);
const { SAFETY_LESSON_08 } = await import(`${S}data/lesson08.ts`);
const W = await import(`${S}pages/safetyCardWalkA.ts`);
const ART = {
  rehearsalRoom: await import(`${S}art/rehearsalRoom/geometry.ts`),
  monitorPath: await import(`${S}art/monitorPath/geometry.ts`),
  ppePanels: await import(`${S}art/ppePanels/geometry.ts`),
  loadIn: await import(`${S}art/loadIn/geometry.ts`),
  venuePlan: await import(`${S}art/venuePlan/geometry.ts`),
  dockRoute: await import(`${S}art/dockRoute/geometry.ts`),
};
const { SCREEN_GUIDE_SECTIONS, SCREEN_GUIDE_BUDGET, SCREEN_INTRO_WORDS } = await import('../src/features/lab/screenGuide/types.ts');

type Guide = Record<string, string[]> & { intro?: { learning: string; start: string } };
type Lesson = typeof SAFETY_LESSON_01;
type Card = { id: string; title: string; correctId: string; critical?: boolean; choices: { id: string; dangerous?: true }[] };
const GUIDES = SAFETY_SCREEN_GUIDES_A as Record<string, Guide>;
const SECTION_KEYS: string[] = SCREEN_GUIDE_SECTIONS.map((s: { key: string }) => s.key);
const textOf = (gd: Guide) => SECTION_KEYS.map((k) => gd[k].join('\n')).join('\n');
const allText = (gd: Guide) => `${gd.intro?.learning ?? ''}\n${gd.intro?.start ?? ''}\n${textOf(gd)}`;
const cardsOf = (L: Lesson) => (L.interaction.kind === 'cards' ? L.interaction.cards : []) as Card[];

/** Each card lesson: its data, layout, drawing, data file, the page component and guide key. */
const LESSONS: { L: Lesson; layout: any; art: keyof typeof ART; data: string; page: string; guide: string }[] = [
  { L: SAFETY_LESSON_01, layout: W.SA01_LAYOUT, art: 'rehearsalRoom', data: 'lesson01', page: 'SafetyLesson01Page', guide: 's01_culture_risk' },
  { L: SAFETY_LESSON_03, layout: W.SA03_LAYOUT, art: 'monitorPath', data: 'lesson03', page: 'SafetyLesson03Page', guide: 's03_monitors_audience' },
  { L: SAFETY_LESSON_04, layout: W.SA04_LAYOUT, art: 'ppePanels', data: 'lesson04', page: 'SafetyLesson04Page', guide: 's04_ppe_tools' },
  { L: SAFETY_LESSON_05, layout: W.SA05_LAYOUT, art: 'loadIn', data: 'lesson05', page: 'SafetyLesson05Page', guide: 's05_lifting' },
  { L: SAFETY_LESSON_06, layout: W.SA06_LAYOUT, art: 'venuePlan', data: 'lesson06', page: 'SafetyLesson06Page', guide: 's06_slips_trips' },
  { L: SAFETY_LESSON_08, layout: W.SA08_LAYOUT, art: 'dockRoute', data: 'lesson08', page: 'SafetyLesson08Page', guide: 's08_docks_transport' },
];

const PAGE = `${SP}pages/SafetyCardLessonPage.tsx`;
const ART_FILES = [...Object.keys(ART).flatMap((a) => [`${SP}art/${a}/geometry.ts`, `${SP}art/${a}/scene.tsx`]), `${SP}art/sharedA/ink.ts`, `${SP}art/sharedA/parts.tsx`];
const MY_FILES = [PAGE, ...ART_FILES, `${SP}pages/safetyCardWalkA.ts`, `${SP}pages/groupA.ts`, `${SP}safetyScreenGuidesA.ts`];
const DC = 'src/screens/lab/grounding/pages/DecisionCards.tsx';

describe('1. every group A page has a complete guide', () => {
  it('exactly the six group A pages have one', () => {
    assert.deepEqual(Object.keys(GUIDES).sort(), LESSONS.map((x) => x.guide).sort());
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
      assert.doesNotMatch(t, /\bsafe(ly)?\b/i, 'nothing is called "safe"');
      assert.doesNotMatch(t, /\b(AES\d+|NEC|OSHA|NIOSH|IEC 6\d+)\b/, 'a standard or authority name');
      assert.doesNotMatch(t, /\b(colour|centre|grey|behaviour|metre|practise|organis|recognis)/i, 'British spelling');
      assert.doesNotMatch(t, /\bquiz/i, 'never a quiz');
    });
  }
  it('the page and drawing strings: no "quiz", no "Show me", no "safe", no "N of total", no standards names, no British spelling', () => {
    for (const f of MY_FILES) {
      const strings = [...code(f).matchAll(/'([^'\n]*)'|`([^`]*)`|>([^<>{}\n]+)</g)].map((m) => m[1] ?? m[2] ?? m[3]).join('\n');
      assert.doesNotMatch(strings, /\bquiz/i, `${f}: "quiz"`);
      assert.doesNotMatch(strings, /show me/i, `${f}: "Show me"`);
      assert.doesNotMatch(strings, /\bsafe\b/i, `${f}: "safe"`);
      assert.doesNotMatch(strings, /\b\d+\s+of\s+\d+\b/, `${f}: an "N of total"`);
      assert.doesNotMatch(strings, /\b(AES\d+|NEC|OSHA|NIOSH|IEC 6\d+)\b/, `${f}: a standard name`);
      assert.doesNotMatch(strings, /\b(colour|centre|grey|behaviour|metre)\b/i, `${f}: British spelling`);
    }
  });
});

describe('3. the guides quote the real names', () => {
  const SRC = [PAGE, DC, ...ART_FILES, `${SP}pages/safetyCardWalkA.ts`, ...LESSONS.map((x) => `${SP}data/${x.data}.ts`)].map(code).join('\n');
  const COMMON = ['THE DRAWING', 'KEY', 'TRY IT', 'STOP-WORK DECISION', 'STOP WORK', 'QUICK CHECKS'];
  const NAMES: Record<string, string[]> = {
    s01_culture_risk: [...COMMON, 'THE RESPONSE', 'CREW', 'PERFORMER', 'PUBLIC', 'Heavy case beside the exit', 'A crew member offers to fix it', 'Let them'],
    s03_monitors_audience: [...COMMON, 'MONITOR PATH', 'CONSOLE', 'IEM TRANSMITTER', 'LISTENER', 'FEEDBACK FAULT', 'ROUTING', 'LIMITER', 'AUDIENCE AREA', 'SPEAKER ZONE', 'QUIET ZONE', 'STATUS · AS FOUND', 'SETTING UP', 'LISTENING', 'Starting condition', 'Verifying the signal', 'Before a test signal on stage', 'Bringing the mix up', 'Unexpected spike in the cue'],
    s04_ppe_tools: [...COMMON, 'TASK CARDS', 'TOOL CHECK', 'TOOL TRAY', 'EAR', 'FOOT', 'GLOVE', 'EYE', 'HEAD', 'VEST', 'OVERHEAD ZONE', 'ZONE', 'FLUSH CUTTER', 'UTILITY KNIFE', 'CRACKED HANDLE', 'DEFECTIVE', 'Approved overhead work zone', 'Tool check: cutting a cable tie'],
    s05_lifting: [...COMMON, 'TRUCK', 'RAMP', 'THRESHOLD', 'TIGHT CORNER', 'SET-DOWN', 'STAGE', 'CART', 'HAND TRUCK', 'CREW LEAD', 'RISER', 'PINCH', 'Microphone case, 8 kg / 18 lb', 'Transport case, 110 kg / 243 lb', 'Team lift onto a riser'],
    s06_slips_trips: [...COMMON, 'BEFORE', 'AFTER', 'ROUTE CHECK', 'PUBLIC CORRIDOR', 'CABLE ACROSS AISLE', 'PROPOSED REROUTE', 'EXIT', 'WET', 'OPEN PANEL', 'STEP-FREE ROUTE', 'ENTRANCE', 'AISLE', 'BLOCKS EXIT', 'BLOCKS ACCESS', 'CLEAR', 'Cases stacked in front of an exit', 'A reroute that crosses the exit'],
    s08_docks_transport: [...COMMON, 'STAGE DOOR', 'CORRIDOR', 'DOCK', 'RAMP', 'TRUCK', 'CASE: WOBBLY CASTER', 'PEDESTRIAN LANE', 'LIFT-TRUCK LANE', 'OPERATOR', 'DOCK EDGE', 'DOWNHILL PATH', 'CREW', 'Stage door: a wobbling caster', 'On the loading ramp', 'A runaway case'],
  };
  it('a name list for every guide', () => assert.deepEqual(Object.keys(NAMES).sort(), Object.keys(GUIDES).sort()));
  for (const [id, names] of Object.entries(NAMES)) {
    it(`${id}: every pinned name is on the screen AND in the guide`, () => {
      const gt = allText(GUIDES[id]);
      for (const n of names) {
        assert.ok(SRC.includes(n), `"${n}" is not in the page source, drawing or data`);
        assert.ok(gt.includes(n), `the guide never names "${n}"`);
      }
    });
  }
  it('every card title a guide quotes in “…” is a real card title of that lesson', () => {
    for (const x of LESSONS) {
      const titles = new Set(cardsOf(x.L).map((c) => c.title));
      const choiceTexts = cardsOf(x.L).flatMap((c) => (c as unknown as { choices: { text: string }[] }).choices.map((ch) => ch.text));
      for (const m of allText(GUIDES[x.guide]).matchAll(/“([^”]+)”/g)) {
        const q = m[1];
        assert.ok(titles.has(q) || choiceTexts.some((t) => t.startsWith(q)), `${x.guide}: “${q}” is not a card title or choice`);
      }
    }
  });
});

describe('4. every drawing carries its KEY', () => {
  for (const x of LESSONS) {
    it(`${x.L.id}: one swatch per figure.key line; the page hands over the lesson’s own key; anchors match the layout`, () => {
      assert.equal(ART[x.art].KEY_SWATCHES.length, x.L.figure.key.length);
      const P = code(PAGE);
      const body = P.slice(P.indexOf(`export function ${x.page}(`));
      assert.match(body.slice(0, body.indexOf('\n}\n')), /keyItems=\{L\.figure\.key\} a11yLabel=\{L\.figure\.caption\}/);
      const scene = code(`${SP}art/${x.art}/scene.tsx`);
      assert.match(scene, new RegExp(`keyAnchor="${x.layout.key.replace(/\./g, '\\.')}"`));
      assert.match(scene, new RegExp(`figureAnchor="${x.layout.figure.replace(/\./g, '\\.')}"`));
      assert.match(scene, /<FigureCanvas[\s\S]*swatches=\{KEY_SWATCHES\}/);
    });
  }
  it('the KEY sits inside the drawing’s frame (the shared FigureCanvas draws the KeyPanel in the same View)', () => {
    const D = code(DC);
    const fc = D.slice(D.indexOf('export function FigureCanvas'), D.indexOf('export function KeyPanel'));
    assert.match(fc, /<View style=\{styles\.figure\}>[\s\S]*<Canvas[\s\S]*<KeyPanel items=\{keyItems\} swatches=\{swatches\} \/>[\s\S]*<\/View>/);
  });
  it('no text under 9 pt: every drawing label, every fs and fontSize in the group A files', () => {
    const labels = [
      ...ART.rehearsalRoom.LABELS, ...ART.monitorPath.LABELS, ...ART.ppePanels.LABELS, ...ART.loadIn.LABELS, ...ART.dockRoute.LABELS,
      ...ART.loadIn.itemLabels(['1 kg / 2 lb', '', '', '', '']), ...ART.venuePlan.labelsFor('before'), ...ART.venuePlan.labelsFor('after'),
    ] as { fs?: number; text: string }[];
    for (const l of labels) assert.ok((l.fs ?? 10) >= 9, `${l.text}: ${l.fs}`);
    for (const f of MY_FILES) {
      for (const m of code(f).matchAll(/fontSize:\s*([\d.]+)/g)) assert.ok(Number(m[1]) >= 9, `${f}: fontSize ${m[1]}`);
      for (const m of code(f).matchAll(/\bfs:\s*([\d.]+)/g)) assert.ok(Number(m[1]) >= 9, `${f}: fs ${m[1]}`);
    }
    assert.match(code(DC), /export const figFont = \(fs: number, k: number\) => Math\.max\(MIN_PT, fs \* k\)/);
  });
  it('no person parts and no hands (S10): people are position marks only', () => {
    for (const f of ART_FILES) assert.doesNotMatch(code(f), /PlayerFigure|FigureHead|\b(hand|hands|arm|arms|finger|fingers|torso|leg|legs)\b/, f);
    assert.match(code(`${SP}art/sharedA/parts.tsx`), /export function PersonMark\(\{ x, y, color \}[^)]*\) \{\s*return \(\s*<Group>\s*<Circle[^>]*\/>\s*<Circle[^>]*\/>\s*<\/Group>/);
  });
  it('every person mark stands clear of the hazards it is drawn near', () => {
    type B = { x: number; y: number; w: number; h: number };
    const R = 6;
    const clear = (p: { x: number; y: number }, b: B, gap = 2) => p.x + R + gap <= b.x || p.x - R - gap >= b.x + b.w || p.y + R + gap <= b.y || p.y - R - gap >= b.y + b.h;
    const A1 = ART.rehearsalRoom;
    for (const p of A1.PEOPLE) for (const b of [A1.BELOW, A1.CASE, A1.EXIT_PATH, A1.AISLE]) assert.ok(clear(p, b), `L1 person at ${p.x},${p.y}`);
    const A3 = ART.monitorPath;
    for (const p of A3.AUDIENCE) for (const b of A3.SPEAKER_ZONES) assert.ok(clear(p, b), `L3 audience at ${p.x},${p.y}`);
    const A5 = ART.loadIn;
    for (const p of [...A5.CREW, A5.LEAD]) for (const b of [A5.RISER, A5.RAMP, A5.CART, A5.HAND_TRUCK]) assert.ok(clear(p, b), `L5 person at ${p.x},${p.y}`);
    const A8 = ART.dockRoute;
    const downhill = { x: A8.DOWNHILL.x1 - 60, y: A8.DOWNHILL.y - 4, w: A8.DOWNHILL.x0 - A8.DOWNHILL.x1 + 60, h: 8 };
    for (const p of A8.CREW) for (const b of [A8.TRUCK_LANE, A8.RAMP, A8.TRUCK, downhill]) assert.ok(clear(p, b), `L8 crew at ${p.x},${p.y}`);
  });
  it('Lesson 1: THE RESPONSE strip reads the seven shared steps from the lesson’s own key idea', () => {
    const steps: string[] = ART.rehearsalRoom.responseSteps(SAFETY_LESSON_01.points);
    assert.equal(steps.length, 7);
    assert.equal(steps[0], 'Recognize');
    assert.match(steps[1], /^Stop or hold/);
    assert.match(steps[6], /^Resume only with authorization/);
    assert.match(code(`${SP}art/rehearsalRoom/scene.tsx`), /<WalkAnchor id="sa\.01\.response"/);
    assert.match(code(PAGE), /points=\{L\.points\}/);
  });
  it('Lesson 3: each tag follows its own card (owner answer B8, 2026-12-15), from AS FOUND to LISTENING', () => {
    const G3 = ART.monitorPath;
    const right = (ids: string[]) => G3.monitorStatus(G3.monitorRight((id: string) => ids.includes(id)));
    // it used to count the cards in order (monitorStage): a card answered out of order changed nothing
    assert.equal(G3.monitorStage, undefined);
    assert.equal(right(['s03_card_verify', 's03_card_bring_up']).tags.routing.text, 'VERIFIED', 'a card answered out of order still turns its own tag');
    assert.equal(right(['s03_card_verify', 's03_card_bring_up']).head, 'STATUS · SETTING UP');
    assert.equal(right(['s03_card_verify', 's03_card_bring_up']).tags.path.text, 'UNMUTED', 'the path stays as found until “Starting condition” is right');
    assert.equal(right(['s03_card_start', 's03_card_test_signal']).tags.test.text, 'AUTHORIZED');
    assert.equal(right(['s03_card_start', 's03_card_test_signal']).tags.routing.text, 'UNVERIFIED');
    const found = right([]);
    assert.equal(found.head, 'STATUS · AS FOUND');
    assert.equal(found.meterWord, 'HIGH');
    assert.equal(found.tags.path.text, 'UNMUTED');
    assert.equal(found.tags.routing.text, 'UNVERIFIED');
    assert.equal(found.tags.limiter.text, 'UNKNOWN');
    const set = right(['s03_card_start']);
    assert.equal(set.tags.path.text, 'MUTED');
    assert.equal(set.tags.listener.text, 'NOT WEARING');
    assert.equal(set.meterWord, 'LOW');
    const on = right([...G3.STAGE_CARDS]);
    assert.equal(on.head, 'STATUS · LISTENING');
    // every tag is green; LIMITER follows “Bringing the mix up”, whose status line says the limiter is CONFIGURED
    for (const [id, t] of Object.entries(on.tags) as [string, { ok: boolean; text: string }][]) assert.equal(t.ok, true, id);
    assert.equal(on.tags.limiter.text, 'CONFIGURED');
    const cards = new Set(cardsOf(SAFETY_LESSON_03).map((c) => c.id));
    for (const id of G3.STAGE_CARDS) assert.ok(cards.has(id), id);
  });
  it('Lessons 4 and 5: every panel and equipment card is a real card; the masses come from the card titles', () => {
    const c4 = new Set(cardsOf(SAFETY_LESSON_04).map((c) => c.id));
    for (const p of ART.ppePanels.PANELS) assert.ok(c4.has(p.cardId), p.cardId);
    const c5 = cardsOf(SAFETY_LESSON_05);
    for (const it of ART.loadIn.ITEMS) {
      const card = c5.find((c) => c.id === it.cardId);
      assert.ok(card, it.cardId);
      assert.match(ART.loadIn.massOf(card!.title), /^\d+ kg \/ \d+ lb$/, card!.title);
    }
    assert.match(code(`${SP}art/loadIn/scene.tsx`), /const masses = ITEMS\.map\(\(it\) => massOf\(cardTitles\[it\.cardId\] \?\? ''\)\);/);
  });
  it('Lesson 6: BEFORE flags the exit and the accessible route; AFTER reads clear', () => {
    const before = ART.venuePlan.routeCheck('before');
    const after = ART.venuePlan.routeCheck('after');
    assert.ok(before.every((r: { blocked: boolean }) => r.blocked));
    assert.ok(before.some((r: { text: string }) => /BLOCKS EXIT/.test(r.text)) && before.some((r: { text: string }) => /BLOCKS ACCESS/.test(r.text)));
    assert.ok(after.every((r: { blocked: boolean; text: string }) => !r.blocked && /CLEAR/.test(r.text)));
    assert.match(code(`${SP}art/venuePlan/scene.tsx`), /const \[view, setView\] = useState<View>\('before'\);/);
  });
});

describe('5. the walk', () => {
  for (const x of LESSONS) {
    const walk = W.safetyCardWalk(x.L, x.layout, W.TOUR_TITLES_SA[x.L.num]);
    const reg: Set<string> = W.registeredAnchors(x.L, x.layout);
    it(`${x.L.id}: every lesson anchor (tour, steps, introduces) is registered by the page layout`, () => {
      const all = [
        ...x.L.tour.flatMap((t: { anchor: string | string[] }) => [t.anchor].flat()),
        ...x.L.walkthrough.flatMap((s: { anchor: string | string[] }) => [s.anchor].flat()),
        ...x.L.introduces.map((i: string) => `sa.${W.nn(x.L.num)}.${i}`),
      ];
      for (const a of all) assert.ok(reg.has(a), `${a} is not registered`);
      for (const t of walk.tour) assert.ok(W.TOUR_TITLES_SA[x.L.num][t.id.split('.').pop()!], `${t.id}: a title`);
    });
    it(`${x.L.id}: the drawing registers exactly the drawing anchors its layout names`, () => {
      const scene = code(`${SP}art/${x.art}/scene.tsx`);
      const zones = ((ART[x.art] as { ZONES?: { anchor: string }[] }).ZONES ?? []).map((z) => z.anchor);
      const literal = [...scene.matchAll(/<WalkAnchor id="(sa\.[^"]+)"/g)].map((m) => m[1]);
      if (zones.length) assert.match(scene, /<ZoneAnchors zones=\{ZONES\} k=\{k\} \/>/);
      assert.deepEqual([...zones, ...literal].sort(), [...x.layout.drawing].sort());
    });
    it(`${x.L.id}: every done rule names a real card and its right answer; tap targets are registered`, () => {
      const cards = cardsOf(x.L);
      const ruled = walk.steps.filter((s: { done?: unknown }) => s.done);
      assert.equal(ruled.length, x.L.walkthrough.filter((s: { target?: unknown }) => s.target).length);
      for (const s of ruled) {
        const r = s.done as { param?: string; eq: string };
        const c = cards.find((k) => k.id === r.param);
        assert.ok(c, `${s.id}: ${r.param} is not a card`);
        assert.equal(r.eq, c!.correctId, `${s.id}: the target is the card's right answer`);
      }
      for (const s of walk.steps) for (const t of s.tapTargets ?? []) assert.ok(reg.has(t), `${s.id}: tap target ${t} not registered`);
      assert.deepEqual(walk.steps.map((s: { id: string }) => s.id), x.L.walkthrough.map((s: { id: string }) => `sa.${W.nn(x.L.num)}.${s.id}`));
      for (const s of x.L.walkthrough as { target?: unknown; showMe?: false }[]) if (s.target) assert.equal(s.showMe, false, 'a card step never offers "Show me"');
    });
  }
  it('the page reports what the rules read, and hands the walk no setters', () => {
    const P = code(PAGE);
    assert.match(P, /const NO_SETTERS: WalkSetters = \{\};/);
    assert.match(P, /setters: NO_SETTERS/);
    // …plus `picks`, so a second pick on an answered card is a change the guide sees (pass 2, S2-001).
    assert.match(P, /useWalkState\(\{ \.\.\.Object\.fromEntries\(CARDS\.map\(\(c\) => \[c\.id, cardWalkValue\(c, answers\[c\.id\]\)\]\)\), picks, \.\.\.reported \}\)/);
    assert.match(P, /<CardLessonFrame lesson=\{asCardLesson\(L\)\} ctx=\{frameCtx\} checksAnchor=\{layout\.checks\}/);
  });
  it('stack layouts cover every card exactly once; a lesson with a critical card registers its alert', () => {
    for (const x of LESSONS) {
      const ids = x.layout.groups.flatMap((g: { cardIds: string[] }) => g.cardIds);
      assert.deepEqual([...ids].sort(), cardsOf(x.L).map((c) => c.id).sort(), x.L.id);
      if (cardsOf(x.L).some((c) => c.critical)) assert.ok(W.registeredAnchors(x.L, x.layout).has(x.layout.firstStop));
    }
  });
  it('a card anchor drops the lesson prefix', () => {
    assert.equal(W.cardAnchor(1, 's01_card_cable_aisle'), 'sa.01.card_cable_aisle');
    assert.equal(W.choicesAnchor(8, 's08_card_lanes'), 'sa.08.card_lanes.choices');
  });
});

describe('6. wiring and the stop rules', () => {
  const C = code(`${SP}pages/groupA.ts`);
  it('group A lists exactly its six pages, each self-marking with its guide, none a Rack Unit', () => {
    const nums = [...C.matchAll(/\{ num: (\w+), page: \{/g)].map((m) => m[1]);
    assert.deepEqual(nums, ['1', '3', '4', '5', '6', '8']);
    assert.equal((C.match(/manualDone: true/g) ?? []).length, 6);
    assert.doesNotMatch(C, /rack: true/);
    for (const x of LESSONS) assert.match(C, new RegExp(`Component: ${x.page}, manualDone: true, guide: SAFETY_SCREEN_GUIDES_A\\.${x.guide} \\}`));
  });
  it('the Grounding card pieces are reused, not copied', () => {
    const P = code(PAGE);
    // B8 (2026-12-15): the answers are kept in the page (same rule as the shared useAnswers) so the Lesson 3 guide can clear them
    assert.match(P, /import \{ CardLessonFrame, DecisionCardView, isRight, type Answers \} from '\.\.\/\.\.\/grounding\/pages\/DecisionCards';/);
    assert.ok(P.includes('const pickAnswer = (qid: string, cid: string) => setAnswers((a) => ({ ...a, [qid]: [...(a[qid] ?? []).filter((x) => x !== cid), cid] }));'));
    assert.ok(code(DC).includes('const pick = (qid: string, cid: string) => setAnswers((a) => ({ ...a, [qid]: [...(a[qid] ?? []).filter((x) => x !== cid), cid] }));'), 'the same rule as the shared hook');
    assert.doesNotMatch(P, /function (ChoiceList|CheckCard|GlossaryChips|DetailToggle|StopGlyph)\b/);
    for (const f of ART_FILES.filter((f) => f.endsWith('scene.tsx'))) assert.match(code(f), /import \{ FigLabels, FigureCanvas(, type FigLabel)? \} from '\.\.\/\.\.\/\.\.\/grounding\/pages\/DecisionCards';/, f);
  });
  it('a critical card, and a wrong choice marked dangerous, get the stop-work box and their reason (shared DecisionCards)', () => {
    const D = code(DC);
    // `!c.cautious` is the Grounding lab's flag for a careful wrong answer (audit pass 2, G2-007); no Safety choice sets it.
    assert.match(D, /const stop = !isRightChoice && !c\.cautious && \(critical \|\| !!c\.dangerous\);/);
    assert.match(D, /STOP-WORK DECISION/);
    assert.match(D, /<Text style=\{styles\.stopText\}>\{whyInStopBox\(c\.why\)\}<\/Text>/);
    assert.doesNotMatch(D.slice(D.indexOf('function ChoiceList'), D.indexOf('function CheckCard')), /disabled=\{(?!closed)/, 'a wrong pick never locks');
    // every critical card in group A has at least one choice that is wrong
    for (const x of LESSONS) for (const c of cardsOf(x.L).filter((k) => k.critical)) assert.ok(c.choices.some((ch) => ch.id !== c.correctId), c.id);
  });
  it('done needs every card AND every quick check; nothing blocks PREV / NEXT', () => {
    const P = code(PAGE);
    // B8 (2026-12-15): a card answered right once keeps counting after the Lesson 3 guide clears the shown answers
    assert.match(P, /const cardsRight = CARDS\.every\(\(c\) => isRight\(answers, c\.id, c\.correctId\) \|\| everRight\[c\.id\] === true\);/);
    assert.match(P, /markDone: \(\) => setChecksRight\(true\)/);
    assert.match(P, /if \(checksRight && cardsRight && !ctx\.isDone\) ctx\.markDone\(\);/);
    assert.doesNotMatch(P, /goTo|blockNext|disableNext/);
  });
  it('glossary chips come only from the lesson’s own list (none drawn for an empty list); MORE DETAIL starts closed', () => {
    const D = code(DC);
    assert.match(D, /<GlossaryChips names=\{L\.glossary\} \/>/);
    assert.match(D, /if \(!names\.length\) return null;/);
    assert.match(D, /const \[open, setOpen\] = useState\(false\);/);
  });
  it('no sound, no motion, no credit call, no raw Alert in the group A files', () => {
    for (const f of MY_FILES) {
      const c = code(f);
      assert.doesNotMatch(c, /markLabUnit|labCompletion|Alert\.alert/, f);
      assert.doesNotMatch(c, /expo-av|expo-audio|startFenced|armFence|playTone|ApeDsp/, `${f}: sound`);
      assert.doesNotMatch(c, /withTiming|withRepeat|useSharedValue|Animated\.|setInterval|setTimeout|useClock|requestAnimationFrame/, `${f}: motion`);
    }
  });
});
