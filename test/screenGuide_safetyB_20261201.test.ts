/**
 * Pro Audio Safety Lab — page group B (Lessons 9 to 14, reference pages 16
 * and 17; owner build go 2026-12-01) — receipts.
 *
 *   1. every group B page has a complete guide (five sections, 1–5 bullets,
 *      TRY THIS 2–3, the intro within its word caps) within its budgets;
 *   2. house copy rules in the guides and the page chrome: knowledge not
 *      skills, no "N of total", "suggest" not "recommend", no build notes,
 *      nothing called "safe", no standards names, American spelling, never
 *      "quiz", no "Show me", no emergency number;
 *   3. the guide quotes the screen's REAL names (in the guide AND in the page
 *      source, the drawing or the data);
 *   4. every drawing carries its KEY (one swatch per figure.key line, the page
 *      hands the lesson's own key, the anchors match the layout); no text
 *      under 9 pt; no person, hand or figure part; nothing moves or sounds;
 *   5. the walk: every lesson anchor is registered by the layout, every done
 *      rule opens a real card, tap targets are registered, no setters;
 *   6. wiring and the stop rules: group B lists exactly its eight pages; the
 *      stop-first cards (L10 contact, L12 heat stroke and thunder) are
 *      critical and their right answer is the stop choice; Lesson 12 runs in
 *      array order; Lesson 14 lists FIND IT BEFORE WORK first; the reference
 *      pages save nothing and score nothing.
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
const { SAFETY_SCREEN_GUIDES_B } = await import(`${S}safetyScreenGuidesB.ts`);
const { SAFETY_LESSON_09 } = await import(`${S}data/lesson09.ts`);
const { SAFETY_LESSON_10 } = await import(`${S}data/lesson10.ts`);
const { SAFETY_LESSON_11 } = await import(`${S}data/lesson11.ts`);
const { SAFETY_LESSON_12 } = await import(`${S}data/lesson12.ts`);
const { SAFETY_LESSON_13 } = await import(`${S}data/lesson13.ts`);
const { SAFETY_LESSON_14 } = await import(`${S}data/lesson14.ts`);
const REF = await import(`${S}data/reference.ts`);
const W = await import(`${S}pages/bWalk.ts`);
const ART = {
  b_scenes: await import(`${S}art/b_scenes/geometry.ts`),
  b_items: await import(`${S}art/b_items/geometry.ts`),
  b_ergo: await import(`${S}art/b_ergo/geometry.ts`),
  b_festival: await import(`${S}art/b_festival/geometry.ts`),
  b_conversation: await import(`${S}art/b_conversation/geometry.ts`),
  b_theater: await import(`${S}art/b_theater/geometry.ts`),
};
const { SCREEN_GUIDE_SECTIONS, SCREEN_GUIDE_BUDGET, SCREEN_INTRO_WORDS } = await import('../src/features/lab/screenGuide/types.ts');

type Guide = Record<string, string[]> & { intro?: { learning: string; start: string } };
type Lesson = typeof SAFETY_LESSON_09;
const GUIDES = SAFETY_SCREEN_GUIDES_B as Record<string, Guide>;
const SECTION_KEYS: string[] = SCREEN_GUIDE_SECTIONS.map((s: { key: string }) => s.key);
const textOf = (gd: Guide) => SECTION_KEYS.map((k) => gd[k].join('\n')).join('\n');
const allText = (gd: Guide) => `${gd.intro?.learning ?? ''}\n${gd.intro?.start ?? ''}\n${textOf(gd)}`;

const LESSONS: { L: Lesson; layout: any; art: keyof typeof ART; guide: string }[] = [
  { L: SAFETY_LESSON_09, layout: W.B09_LAYOUT, art: 'b_scenes', guide: 's09_heights_rigging' },
  { L: SAFETY_LESSON_10, layout: W.B10_LAYOUT, art: 'b_items', guide: 's10_electrical_fire' },
  { L: SAFETY_LESSON_11, layout: W.B11_LAYOUT, art: 'b_ergo', guide: 's11_ergonomics' },
  { L: SAFETY_LESSON_12, layout: W.B12_LAYOUT, art: 'b_festival', guide: 's12_outdoor' },
  { L: SAFETY_LESSON_13, layout: W.B13_LAYOUT, art: 'b_conversation', guide: 's13_communication' },
  { L: SAFETY_LESSON_14, layout: W.B14_LAYOUT, art: 'b_theater', guide: 's14_emergency' },
];

const PAGE_FILES = ['BCardParts.tsx', 'BLessonPage.tsx', 'BLessonPages.tsx', 'BReferencePages.tsx'].map((f) => `${SP}pages/${f}`);
const ART_FILES = [...Object.keys(ART).flatMap((a) => [`${SP}art/${a}/geometry.ts`, `${SP}art/${a}/scene.tsx`]), `${SP}art/b_common/BFigure.tsx`];
const MY_FILES = [...PAGE_FILES, ...ART_FILES, `${SP}pages/bWalk.ts`, `${SP}pages/groupB.ts`, `${SP}safetyScreenGuidesB.ts`];
const DATA_FILES = ['lesson09', 'lesson10', 'lesson11', 'lesson12', 'lesson13', 'lesson14', 'reference'].map((f) => `${SP}data/${f}.ts`);
/** Strings a learner can read in a file: literals, template text and JSX text. */
const stringsOf = (f: string) => [...code(f).matchAll(/'([^'\n]*)'|`([^`]*)`|>([^<>{}\n]+)</g)].map((m) => m[1] ?? m[2] ?? m[3]).join('\n');

describe('1. every group B page has a complete guide', () => {
  it('exactly the eight group B pages have one', () => {
    assert.deepEqual(Object.keys(GUIDES).sort(), ['ref_checklist', 'ref_principles', 's09_heights_rigging', 's10_electrical_fire', 's11_ergonomics', 's12_outdoor', 's13_communication', 's14_emergency']);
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
      assert.ok(gd.intro.learning.trim().split(/\s+/).length <= SCREEN_INTRO_WORDS.learning, `${id}: intro.learning over the cap`);
      assert.ok(gd.intro.start.trim().split(/\s+/).length <= SCREEN_INTRO_WORDS.start, `${id}: intro.start over the cap`);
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
      assert.doesNotMatch(t.replace(/\bWHO is asking\b/g, ''), /\bWHO\b/, 'the organization (the drawing’s WHO label is fine)');
      assert.doesNotMatch(t, /\b(colour|centre|grey|behaviour|metre|practise|organis|recognis)/i, 'British spelling');
      assert.doesNotMatch(t, /\bquiz/i, 'never a quiz');
      assert.doesNotMatch(t, /\b911\b|\b112\b|\b999\b/, 'no emergency number');
    });
  }
  it('the page chrome and drawings: no "quiz", no "Show me", no "safe" verdict, no "N of total", no standards names, no emergency number', () => {
    for (const f of MY_FILES) {
      const strings = stringsOf(f);
      assert.doesNotMatch(strings, /\bquiz/i, `${f}: "quiz"`);
      assert.doesNotMatch(strings, /show me/i, `${f}: "Show me"`);
      assert.doesNotMatch(strings, /\bsafe\b/i, `${f}: "safe"`);
      assert.doesNotMatch(strings, /\b\d+\s+of\s+\d+\b/, `${f}: an "N of total"`);
      assert.doesNotMatch(strings, /\b(AES\d+|NEC|OSHA|NIOSH|IEC 6\d+)\b/, `${f}: a standard name`);
      assert.doesNotMatch(strings, /\b911\b/, `${f}: an emergency number`);
    }
  });
});

describe('3. the guides quote the real names', () => {
  const SRC = [...MY_FILES.filter((f) => !f.endsWith('safetyScreenGuidesB.ts')), ...DATA_FILES, 'src/screens/lab/grounding/pages/DecisionCards.tsx'].map(code).join('\n');
  const NAMES: Record<string, string[]> = {
    s09_heights_rigging: ['THE DRAWING', 'PLATFORM', 'BELOW WORK', 'TAG AND PLAN', 'NO RECORD', 'KEY', 'SCENES AND THE TASK CARD', 'STOP-WORK DECISION', 'STOP WORK', 'QUICK CHECKS', 'CRACKED RAIL, NO FOOT', 'NO VERIFIED APPROVAL', 'PROCEED IN YOUR ROLE', 'The ladder with a cracked rail', 'A loudspeaker array with no approval paperwork'],
    s10_electrical_fire: ['THE DRAWING', 'KEYBOARD SUPPLY', 'METAL RACK', 'RESPONSE TAGS', 'ROUTINE USE', 'NO USE + NOTIFY', 'EMERGENCY', 'NO PIN BY DESIGN', 'PIN GONE', 'THE ITEMS · OPEN ONE', 'Emergency: possible contact with energized gear', 'STOP-WORK DECISION', 'STOP WORK', 'QUICK CHECKS', 'Smoke from the amp rack'],
    s11_ergonomics: ['THE DRAWING', 'WORKSTATION · SIDE VIEW', 'SHIFT TIMELINE', 'CHAIR', 'DISPLAY', 'RAISE IT HERE', 'KEYBOARD + MOUSE', 'REACH AREA', 'FOOT SUPPORT', 'LOAD-IN', 'DRIVE HOME: TRANSPORT PLAN', 'STUDIO AND SHIFT CARDS · OPEN ONE', 'QUICK CHECKS', 'BREAK / SWAP', 'NO BREAKS PLANNED', 'RESTED DRIVER', 'MOST-USED CONTROLLER: OUT OF REACH', 'Studio: the low display', 'Studio: the long reach', 'Shift: a sixteen-hour day', 'Shift: the drive home'],
    s12_outdoor: ['LATER', 'EARLIER', 'THE DAY · STEP THROUGH', 'WEATHER (FICTIONAL)', 'SITE PLAN (FICTIONAL)', 'SHELTER BUILDING', 'HARD-TOP VEHICLES', 'STAGE', 'MIX TENT', 'CREW CANOPY', 'WIND', 'PLAN THRESHOLD', 'THUNDER CLOCK', 'THE DAY, IN ORDER', 'OVER THRESHOLD', 'BACK TO 0', 'STOP-WORK DECISION', 'STOP WORK', 'QUICK CHECKS', '1:45 p.m. A crew member is confused', '3:40 p.m. Thunder', '4:10 p.m. Thunder again'],
    s13_communication: ['REQUESTS · OPEN ONE', 'TRY IT', 'THE DRAWING', 'WHO', 'REQUEST', 'REPLY CHOICES · UNDER TRY IT', 'A GOOD REPLY:', 'CLOSED LOOP', 'SAY IT', 'REPEAT BACK', 'CONFIRM', 'NAME THE CONCERN', 'HOLD OR STOP', 'OFFER A SAFER WAY', 'NOTIFY AND CONFIRM', 'STOP-WORK DECISION', 'STOP WORK', 'QUICK CHECKS', 'The manager insists'],
    s14_emergency: ['THE DRAWING', 'Juniper Street Theater', 'FIND IT BEFORE WORK', 'EMERGENCIES · PRACTICE ONLY', 'STAGE', 'SEATING', 'MIX', 'LOBBY', 'BACKSTAGE CORRIDOR', 'EQUIPMENT ROOM', 'LOADING DOCK', 'PARKING LOT', 'ALT. ROUTE', 'ASSEMBLY AREA', 'BOX OFFICE', 'AED', 'AL', 'EL', 'STOP-WORK DECISION', 'STOP WORK', 'QUICK CHECKS', 'Before work: exits and an alternative route', 'Before work: the AED and the first-aid kit', 'Emergency: smoke in the equipment room'],
    ref_principles: ['THE TEN PRINCIPLES', 'People first'],
    ref_checklist: ['BEFORE WORK', 'DURING WORK', 'AFTER WORK', 'CLEAR MY CHECKS'],
  };
  /** Section heads the page builds by upper-casing the data's own words. */
  const UPPERED = new Set(['BEFORE WORK', 'DURING WORK', 'AFTER WORK']);
  it('a name list for every guide', () => assert.deepEqual(Object.keys(NAMES).sort(), Object.keys(GUIDES).sort()));
  for (const [id, names] of Object.entries(NAMES)) {
    it(`${id}: every pinned name is on the screen AND in the guide`, () => {
      const gt = allText(GUIDES[id]);
      for (const n of names) {
        const onScreen = SRC.includes(n) || (UPPERED.has(n) && SRC.toUpperCase().includes(n));
        assert.ok(onScreen, `"${n}" is not in the page source, drawing or data`);
        assert.ok(gt.includes(n), `the guide never names "${n}"`);
      }
    });
  }
  it('the checklist heads come from the data, upper-cased by the page', () => {
    assert.deepEqual(REF.PREPRODUCTION_CHECKLIST.map((s: { section: string }) => s.section.toUpperCase()), ['BEFORE WORK', 'DURING WORK', 'AFTER WORK']);
    assert.match(code(`${SP}pages/BReferencePages.tsx`), /title=\{sec\.section\.toUpperCase\(\)\}/);
  });
});

describe('4. every drawing carries its KEY', () => {
  const PAGES = code(`${SP}pages/BLessonPages.tsx`);
  for (const x of LESSONS) {
    it(`${x.L.id}: one swatch per figure.key line; the page hands over the lesson’s own key; the anchors match the layout`, () => {
      assert.equal(ART[x.art].KEY_SWATCHES.length, x.L.figure.key.length);
      const name = `SAFETY_LESSON_${String(x.L.num).padStart(2, '0')}`;
      assert.match(PAGES, new RegExp(`keyItems=\\{${name}\\.figure\\.key\\}`));
      assert.match(PAGES, new RegExp(`a11yLabel=\\{${name}\\.figure\\.caption\\}`));
      const scene = code(`${SP}art/${x.art}/scene.tsx`);
      assert.match(scene, new RegExp(`keyAnchor="${x.layout.key.replace(/\./g, '\\.')}"`));
      assert.match(scene, new RegExp(`figureAnchor="${x.layout.figure.replace(/\./g, '\\.')}"`));
      for (const m of x.layout.marks ?? []) assert.match(scene, new RegExp(`id: '${m.replace(/\./g, '\\.')}'`), `${m} is placed by the scene`);
      assert.match(scene, new RegExp(`num=\\{${x.L.num}\\}`));
    });
  }
  it('the frame is the Grounding lab’s FigureCanvas: the KEY sits inside the drawing’s frame', () => {
    const B = code(`${SP}art/b_common/BFigure.tsx`);
    assert.match(B, /<FigureCanvas/);
    assert.match(B, /keyItems=\{keyItems\}/);
    const D = code('src/screens/lab/grounding/pages/DecisionCards.tsx');
    const fc = D.slice(D.indexOf('export function FigureCanvas'), D.indexOf('export function KeyPanel'));
    assert.match(fc, /<View style=\{styles\.figure\}>[\s\S]*<Canvas[\s\S]*<KeyPanel items=\{keyItems\} swatches=\{swatches\} \/>[\s\S]*<\/View>/);
  });
  it('no text under 9 pt: every drawing label (fixed and dynamic), every style in the group B files', () => {
    const chosenAll = () => true;
    const labelSets: { fs?: number; text: string }[][] = [
      ...Object.values(ART).map((a) => a.LABELS as { fs?: number; text: string }[]),
      ART.b_scenes.cueLabels(chosenAll),
      ART.b_items.tagLabels(chosenAll),
      ART.b_ergo.dynamicLabels(false, false),
      ART.b_ergo.dynamicLabels(true, true),
      ART.b_conversation.requestLabels(undefined),
      ...SAFETY_LESSON_13.interaction.cards.map((c: { id: string }) => ART.b_conversation.requestLabels(c.id)),
      ...SAFETY_LESSON_12.interaction.cards.map((c: { id: string; title: string }, i: number) =>
        ART.b_festival.stepLabels(SAFETY_LESSON_12.interaction.cards.map((k: { title: string }) => k.title), i, c.id),
      ),
    ];
    for (const set of labelSets) for (const l of set) assert.ok((l.fs ?? 10) >= 9, `${l.text}: ${l.fs}`);
    for (const f of MY_FILES) for (const m of code(f).matchAll(/fontSize:\s*([\d.]+)/g)) assert.ok(Number(m[1]) >= 9, `${f}: fontSize ${m[1]}`);
  });
  it('no person is drawn and no hands: the drawings have no figure parts', () => {
    for (const f of ART_FILES) assert.doesNotMatch(code(f), /PlayerFigure|FigureHead|\bhand(s)?\b|\barm\b|\bhead\b/i, f);
  });
  it('nothing moves, blinks or plays a sound', () => {
    for (const f of MY_FILES) {
      const c = code(f);
      assert.doesNotMatch(c, /setTimeout|setInterval|requestAnimationFrame|withRepeat|withTiming|Animated\b|useFrameCallback|useClock/, `${f}: motion`);
      assert.doesNotMatch(c, /startFenced|expo-av|expo-audio|Audio\./, `${f}: sound`);
    }
  });
  it('decorative SVG stays hidden: the group B files draw with Skia (one labeled image) and the frame’s hidden swatches', () => {
    for (const f of MY_FILES) assert.doesNotMatch(code(f), /<Svg\b/, `${f}: an <Svg> root`);
  });
  it('Lesson 14: the map KEY lists the exits, the alternative route, the assembly area, the AED, first aid, the alarm point and the emergency lead', () => {
    const k = SAFETY_LESSON_14.figure.key.join(' | ');
    for (const w of ['Exit', 'Alternative route', 'Assembly area', 'AED', 'First-aid kit', 'Alarm point', 'Emergency lead']) assert.ok(k.includes(w), w);
    const M = ART.b_theater;
    assert.deepEqual(M.EXITS.map((e: { id: string }) => e.id), ['E1', 'E2', 'E3']);
    assert.deepEqual(M.MARKERS.map((m: { id: string }) => m.id).sort(), ['aed', 'alarm', 'assembly', 'first_aid', 'lead']);
    // house left is the map's left (audience faces the stage at the top): E2 on the left wall
    const e2 = M.EXITS.find((e: { id: string }) => e.id === 'E2');
    assert.equal(e2.cx, M.BUILDING.x);
    // the alarm point is by E2; the AED is in the lobby beside the box office
    const al = M.MARKERS.find((m: { id: string }) => m.id === 'alarm');
    assert.ok(Math.hypot(al.cx - e2.cx, al.cy - e2.cy) < 40, 'alarm by E2');
    const aed = M.MARKERS.find((m: { id: string }) => m.id === 'aed');
    const lobby = M.ROOMS.lobby;
    assert.ok(aed.cy > lobby.y && aed.cy < lobby.y + lobby.h, 'AED in the lobby');
    assert.ok(Math.abs(aed.cx - M.ROOMS.boxOffice.x) < 20, 'AED beside the box office');
    // the assembly area is outside the building, in the parking lot
    assert.ok(M.ASSEMBLY.y > M.BUILDING.y + M.BUILDING.h && M.ASSEMBLY.y >= M.LOT.y);
  });
});

describe('5. the walk', () => {
  for (const x of LESSONS) {
    const walk = W.bLessonWalk(x.L, x.layout, W.TOUR_TITLES_B[x.L.num]);
    const reg: Set<string> = W.registeredAnchors(x.L, x.layout);
    it(`${x.L.id}: every lesson anchor (tour, steps, introduces) is registered by the page layout`, () => {
      const all = [
        ...x.L.tour.flatMap((t: { anchor: string | string[] }) => [t.anchor].flat()),
        ...x.L.walkthrough.flatMap((s: { anchor: string | string[] }) => [s.anchor].flat()),
        ...x.L.introduces.map((i: string) => `sa.${W.nn(x.L.num)}.${i}`),
      ];
      for (const a of all) assert.ok(reg.has(a), `${a} is not registered`);
      for (const t of walk.tour) assert.ok(W.TOUR_TITLES_B[x.L.num][t.id.split('.').pop()!], `${t.id}: a title`);
    });
    it(`${x.L.id}: every done rule opens a real card; tap targets are registered; ids keep the lesson's step ids`, () => {
      const cards = x.L.interaction.cards as { id: string }[];
      const ruled = walk.steps.filter((s: { done?: unknown }) => s.done);
      assert.equal(ruled.length, x.L.walkthrough.filter((s: { target?: unknown }) => s.target).length);
      for (const s of ruled) {
        const r = s.done as { state?: string; eq: string };
        assert.equal(r.state, 'card', `${s.id}: a card-open rule`);
        assert.ok(cards.some((c) => c.id === r.eq), `${s.id}: ${r.eq} is not a card`);
      }
      for (const s of walk.steps) for (const t of s.tapTargets ?? []) assert.ok(reg.has(t), `${s.id}: tap target ${t} not registered`);
      assert.deepEqual(walk.steps.map((s: { id: string }) => s.id), x.L.walkthrough.map((s: { id: string }) => `sa.${W.nn(x.L.num)}.${s.id}`));
      assert.equal(walk.id, `safety.l${W.nn(x.L.num)}`);
    });
    it(`${x.L.id}: layout spots and sections name real cards; a stop anchor names a critical card`, () => {
      const ids = new Set((x.L.interaction.cards as { id: string }[]).map((c) => c.id));
      for (const id of x.layout.spots ?? []) assert.ok(ids.has(id), id);
      for (const id of x.layout.stopFirst ?? []) assert.ok(ids.has(id), id);
      if (x.layout.stop) assert.ok((x.L.interaction.cards as { id: string; critical?: boolean }[]).find((c) => c.id === x.layout.stop.cardId)?.critical);
      if (x.layout.sections) {
        const listed = x.layout.sections.flatMap((s: { cardIds: string[] }) => s.cardIds);
        assert.deepEqual([...listed].sort(), [...ids].sort(), 'sections hold every card once');
      }
    });
  }
  it('the page reports the open card and hands the walk no setters', () => {
    const P = code(`${SP}pages/BLessonPage.tsx`);
    assert.match(P, /const NO_SETTERS: WalkSetters = \{\};/);
    assert.match(P, /setters: NO_SETTERS/);
    // …plus `opens`, so tapping a card that is already open is a change the guide sees (pass 2, S2-002).
    assert.match(P, /useWalkState\(\{ card: openId, opens \}\)/);
    assert.match(P, /<CardLessonFrame lesson=\{asCardLesson\(L\)\} ctx=\{frameCtx\} checksAnchor=\{cfg\.layout\.checks\}/);
  });
  it('done needs every card AND every quick check (group A’s rule, the lab’s HANDS_ON sentence); nothing blocks PREV / NEXT', () => {
    const P = code(`${SP}pages/BLessonPage.tsx`);
    assert.match(P, /const cardsRight = CARDS\.every\(\(c\) => isRight\(answers, c\.id, c\.correctId\)\);/);
    assert.match(P, /markDone: \(\) => setChecksRight\(true\)/);
    assert.match(P, /if \(checksRight && cardsRight && !ctx\.isDone\) ctx\.markDone\(\);/);
    assert.doesNotMatch(P, /goTo|blockNext|disableNext/);
  });
});

describe('6. wiring and the stop rules', () => {
  const G = code(`${SP}pages/groupB.ts`);
  it('group B lists exactly its eight pages: six self-marking lessons with guides, two reading pages, none a Rack Unit', () => {
    const nums = [...G.matchAll(/\{ num: (\w+), page: \{/g)].map((m) => m[1]);
    assert.deepEqual(nums, ['9', '10', '11', '12', '13', '14', '16', '17']);
    assert.equal((G.match(/manualDone: true/g) ?? []).length, 6);
    assert.equal((G.match(/reading: true/g) ?? []).length, 2);
    assert.doesNotMatch(G, /rack: true/);
    for (const k of Object.keys(GUIDES)) assert.match(G, new RegExp(`guide: SAFETY_SCREEN_GUIDES_B\\.${k}\\b`));
  });
  it('stop-first cards: Lesson 10’s contact card, Lesson 12’s heat-stroke and thunder cards; each critical, right answer = the stop choice', () => {
    assert.deepEqual([...W.B10_LAYOUT.stopFirst], ['s10_card_contact']);
    assert.deepEqual([...W.B12_LAYOUT.stopFirst], ['s12_card_heatstroke', 's12_card_thunder']);
    const find = (L: Lesson, id: string) => (L.interaction.cards as { id: string; critical?: boolean; correctId: string; choices: { id: string; text: string }[] }[]).find((c) => c.id === id)!;
    const checks: [Lesson, string, RegExp][] = [
      [SAFETY_LESSON_10, 's10_card_contact', /Do not touch them/],
      [SAFETY_LESSON_12, 's12_card_heatstroke', /Call emergency services/],
      [SAFETY_LESSON_12, 's12_card_thunder', /Stop work and direct people to substantial shelter/],
    ];
    for (const [L, id, re] of checks) {
      const c = find(L, id);
      assert.ok(c.critical, `${id} critical`);
      assert.match(c.choices.find((ch) => ch.id === c.correctId)!.text, re, `${id}: the right answer is the stop choice`);
    }
    const P = code(`${SP}pages/BCardParts.tsx`);
    assert.match(P, /const closed = stopFirst && !right && !isRightChoice;/);
    assert.match(P, /onPress=\{closed \? undefined : \(\) => onPick\(c\.id\)\}/);
    // The open card is BPickedCard since the pass-1 redo (S-CODE-004): one place, under the list or under the drawing.
    assert.match(P, /stopFirst=\{!!layout\.stopFirst\?\.includes\(card\.id\)\}/);
  });
  it('a critical card and a dangerous wrong choice get the STOP WORK box and their reason; a wrong pick never locks', () => {
    const P = code(`${SP}pages/BCardParts.tsx`);
    // …but never a choice the lesson marks `cautious` (pass-1 redo, S-TXT2-002: Grounding's rule, G2-007).
    assert.match(P, /const stop = !isRightChoice && !c\.cautious && \(critical \|\| !!c\.dangerous\);/);
    assert.match(P, /STOP-WORK DECISION/);
    assert.match(P, /<Text style=\{styles\.stopText\}>\{c\.why\}<\/Text>/);
    assert.match(P, /Try another answer\./);
    assert.doesNotMatch(P, /disabled=\{(right|picked|tried)/, 'answered choices stay pressable');
  });
  it('Lesson 12: EARLIER / LATER step the cards in array order; every card title starts with its time', () => {
    const P = code(`${SP}pages/BCardParts.tsx`);
    assert.match(P, /const prev = idx > 0 \? cards\[idx - 1\] : undefined;/);
    assert.match(P, /const next = idx < 0 \? cards\[0\] : cards\[idx \+ 1\];/);
    assert.match(code(`${SP}pages/BLessonPages.tsx`), /clock: \{ label: \(c\) => `\$\{timeOf\(c\.title\)\} \$\{halfOf\(c\.title\)\}` \}/);
    const F = ART.b_festival;
    for (const c of SAFETY_LESSON_12.interaction.cards as { title: string }[]) assert.match(F.timeOf(c.title), /^\d{1,2}:\d{2}$/, c.title);
    assert.equal(F.halfOf('8:00 a.m. Setup'), 'a.m.');
    assert.equal(F.halfOf('3:40 p.m. Thunder'), 'p.m.');
    // the thunder clock restarts on new thunder and never reads "clear" before 30 minutes
    assert.equal(F.weatherAt('s12_card_thunder_again').minutes, 0);
    assert.ok((F.weatherAt('s12_card_clearing').minutes ?? 0) >= 30);
  });
  it('Lesson 14: FIND IT BEFORE WORK comes first and holds the four "Before work" cards', () => {
    const [first, second] = W.B14_LAYOUT.sections;
    assert.equal(first.heading, 'FIND IT BEFORE WORK');
    const titles = (ids: readonly string[]) => ids.map((id) => (SAFETY_LESSON_14.interaction.cards as { id: string; title: string }[]).find((c) => c.id === id)!.title);
    for (const t of titles(first.cardIds)) assert.match(t, /^Before work:/);
    for (const t of titles(second.cardIds)) assert.match(t, /^Emergency:/);
  });
  it('glossary chips come only from the lesson’s own list (an empty list shows no row)', () => {
    const D = code('src/screens/lab/grounding/pages/DecisionCards.tsx');
    assert.match(D, /<GlossaryChips names=\{L\.glossary\} \/>/);
    assert.match(D, /if \(!names\.length\) return null;/);
  });
  it('the reference pages: every principle in data order with the footer; the checklist note first; ticks are memory only, never saved, never credit', () => {
    const R = code(`${SP}pages/BReferencePages.tsx`);
    assert.match(R, /\{TEN_PRINCIPLES\.map\(\(p, i\) => \(/);
    assert.match(R, /TEN_PRINCIPLES_FOOTER\.brand/);
    assert.match(R, /TEN_PRINCIPLES_FOOTER\.note/);
    assert.ok(R.indexOf('{CHECKLIST_NOTE}') > 0 && R.indexOf('{CHECKLIST_NOTE}') < R.indexOf('PREPRODUCTION_CHECKLIST.map'), 'the note comes before the lists');
    assert.match(R, /useState<ReadonlySet<string>>\(new Set\(\)\)/);
    assert.doesNotMatch(R, /createLocalStore|AsyncStorage|localStorage|markDone|markLabUnit|labCompletion/);
    assert.equal(REF.TEN_PRINCIPLES.length, 10);
  });
  it('nothing in group B records credit or raises a platform alert', () => {
    for (const f of MY_FILES) assert.doesNotMatch(code(f), /markLabUnit|labCompletion|Alert\.alert/, f);
  });
});
