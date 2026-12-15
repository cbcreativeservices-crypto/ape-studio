/**
 * Owner answers of 2026-12-15, the shared GUIDE ENGINE (fixer ENG).
 *
 * E6 "Yes: show the top of a tall part". On a long card lesson, the guide card
 *    about a part TALLER than the screen was placed under that part, so the
 *    page could only show the card with the part's FOOT (Grounding Lesson 5,
 *    INSPECTION CARDS, 3,450 pt tall: the page stopped at the last of the
 *    seven cards). The card about such a part now goes ABOVE it and the page
 *    shows the card with the part's TOP under it. A part that fits on screen
 *    is placed and shown exactly as before; a rack page is untouched.
 *
 * F6 "Yes: fix Show me in the shared engine, then check every lab's guide".
 *    "Show me" on a step whose settings were ALREADY right set nothing, so no
 *    change was ever reported and the step went on waiting for a tap or for
 *    "Skip this step ›". It now counts the step, through the same judging as
 *    any change (the beat, then the DONE card), and calls no setter.
 *    The engine is shared by every shipped guide, whose wording and step
 *    behaviour are locked (rules 63 to 70): sections 5 to 8 are the ratchet
 *    that nothing else moved, and section 6 is the list, per lab, of every
 *    step the new line can reach.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('.') && !/\.[cm]?[jt]sx?$/.test(specifier)) {
      for (const ext of ['.ts', '.tsx', '/index.ts']) {
        const candidate = new URL(specifier + ext, context.parentURL);
        if (existsSync(fileURLToPath(candidate))) return { url: candidate.href, shortCircuit: true };
      }
    }
    return nextResolve(specifier, context);
  },
});

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
/** Source with comments stripped: a name in a comment proves nothing. */
const code = (p: string) => read(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');

const RD = await import('../src/features/lab/walkthrough/revealDelta.ts');
const LY = await import('../src/features/lab/walkthrough/layout.ts');
const E = await import('../src/features/lab/walkthrough/evaluate.ts');
const F = await import('../src/features/lab/walkthrough/flow.ts');
const SG = await import('../src/features/lab/walkthrough/segue.ts');

const HOST = read('src/features/lab/walkthrough/WalkthroughHost.tsx');
const HOST_CODE = code('src/features/lab/walkthrough/WalkthroughHost.tsx');
const REVEAL = read('src/features/lab/walkthrough/pageReveal.tsx');

type Val = number | string | boolean;
type State = Record<string, Val | undefined>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Rule = any;
type Step = { id?: string; do: string; done?: Rule; requires?: { rule: Rule }[]; needsSound?: boolean };
type Walk = { title: string; steps: Step[] };
type Rect = { x: number; y: number; w: number; h: number };

// ───────────────────────────────────────────────────────────────── E6 ──

describe('E6 · 1. what "taller than the screen" means', () => {
  // A 375 x 812 phone: the page on screen is 706 pt tall (the lab header above it), the room 706 - 2 x 12.
  const VIEW_H = 706;
  it('the room is the page on screen less the margin at each edge (the same room revealDelta works with)', () => {
    assert.equal(RD.REVEAL_MARGIN, 12);
    assert.equal(RD.tallerThanScreen(682, VIEW_H), false, 'exactly the room: it fits');
    assert.equal(RD.tallerThanScreen(683, VIEW_H), true);
    assert.equal(RD.tallerThanScreen(3450, VIEW_H), true, 'Grounding Lesson 5, INSPECTION CARDS');
    assert.equal(RD.tallerThanScreen(286, VIEW_H), false, 'a drawing');
  });
  it('not measured yet, no scrolling page, or nothing lit: never tall', () => {
    assert.equal(RD.tallerThanScreen(3450, null), false);
    assert.equal(RD.tallerThanScreen(3450, undefined), false);
    assert.equal(RD.tallerThanScreen(3450, 0), false);
    assert.equal(RD.tallerThanScreen(0, VIEW_H), false);
  });
});

describe('E6 · 2. the card about a tall part goes above it, and the page shows the part’s top', () => {
  // Grounding Lesson 5 as measured at 375 x 812 on 2026-12-15: a page 8,240 pt long, the INSPECTION CARDS part
  // from 1,850 to 5,300, the screen showing 106 … 812 of the window.
  const PAGE_H = 8240;
  const part: Rect = { x: 12, y: 1850, w: 351, h: 3450 };
  const CARD_H = 131;
  const base = { W: 375, H: PAGE_H, topLimit: 0, bottomLimit: PAGE_H, hard: [] as Rect[], soft: [part], primary: part, cardH: CARD_H, minH: 90 };
  const VIEW = { top: 106, bottom: 812 };
  const cardSpan = (slot: { top?: number; bottom?: number }) => {
    const top = slot.top != null ? slot.top : PAGE_H - (slot.bottom ?? 0) - CARD_H;
    return { top, bottom: top + CARD_H };
  };
  /** Window coordinates with the page at the top: the page's content starts at the view's top. */
  const inWindow = (s: { top: number; bottom: number }) => ({ top: s.top + VIEW.top, bottom: s.bottom + VIEW.top });

  it('before (and still, for a part that is not tall): the card sits under the part, so only its foot can show', () => {
    const slot = LY.placeCard(base);
    const card = cardSpan(slot);
    assert.ok(card.top >= part.y + part.h, 'under the part');
    const by = RD.revealDelta(VIEW, inWindow(card), inWindow({ top: part.y, bottom: part.y + part.h }));
    assert.equal(inWindow(card).bottom - by, VIEW.bottom - 12, 'the card’s foot at the foot of the screen');
    assert.ok(inWindow({ top: part.y, bottom: 0 }).top - by < VIEW.top - 2000, 'and the part’s top is 2,000 pt above the screen');
  });
  it('now: the card hugs the part’s top from above', () => {
    const slot = LY.placeCard({ ...base, above: true });
    assert.equal(slot.top, undefined, 'placed from the band’s foot');
    const card = cardSpan(slot);
    assert.equal(card.bottom, part.y - LY.CARD_GAP, 'its foot one gap above the part');
  });
  it('…and the page shows the card’s first line at the top of the screen with the part’s top under it', () => {
    const card = inWindow(cardSpan(LY.placeCard({ ...base, above: true })));
    const focus = inWindow({ top: part.y, bottom: part.y + part.h });
    const by = RD.revealDelta(VIEW, card, focus);
    assert.equal(card.top - by, VIEW.top + 12, 'the card’s first line at the top');
    assert.equal(focus.top - by, card.bottom - by + LY.CARD_GAP, 'the part begins right under the card');
    assert.ok(focus.top - by < VIEW.top + 12 + CARD_H + 40, 'the part’s TOP is on screen');
    assert.ok(VIEW.bottom - (focus.top - by) > 500, 'with more than 500 pt of the part showing');
  });
  it('one scroll: after that scroll the same look asks for nothing', () => {
    const card = inWindow(cardSpan(LY.placeCard({ ...base, above: true })));
    const focus = inWindow({ top: part.y, bottom: part.y + part.h });
    const by = RD.revealDelta(VIEW, card, focus);
    const moved = (s: { top: number; bottom: number }) => ({ top: s.top - by, bottom: s.bottom - by });
    assert.equal(RD.revealDelta(VIEW, moved(card), moved(focus)), 0);
    assert.equal(RD.revealStep(by, by, 0), null);
  });
  it('no band above the part holds the card (the part begins the page): placed as always', () => {
    const first: Rect = { ...part, y: 20 };
    const i = { ...base, soft: [first], primary: first };
    assert.deepEqual(LY.placeCard({ ...i, above: true }), LY.placeCard(i));
  });
  it('another spot of the card above the part: the band nearest the part’s top', () => {
    const key: Rect = { x: 12, y: 900, w: 351, h: 300 };
    const slot = LY.placeCard({ ...base, soft: [key, part], above: true });
    const card = cardSpan(slot);
    assert.equal(card.bottom, part.y - LY.CARD_GAP);
    assert.ok(card.top >= key.y + key.h + LY.CARD_GAP, 'clear of the other spot');
  });
});

describe('E6 · 3. RATCHET: a part that fits on screen, and every rack page, are placed exactly as before', () => {
  const rects = (seed: number): Rect[] => {
    // A small fixed-sequence generator (no Math.random: the same layouts every run).
    let x = seed;
    const next = () => ((x = (x * 1103515245 + 12345) % 2147483648) / 2147483648);
    const n = 1 + Math.floor(next() * 3);
    return Array.from({ length: n }, () => ({ x: 8, y: Math.round(100 + next() * 1800), w: 359, h: Math.round(40 + next() * 420) }));
  };
  it('`above` missing or false changes nothing, on 200 layouts', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const soft = rects(seed);
      const hard = rects(seed + 1000).slice(0, 1);
      const i = { W: 375, H: 2400, topLimit: seed % 2 ? 96 : 0, bottomLimit: 2400, hard, soft, primary: soft[0], cardH: 120 + (seed % 5) * 40, minH: 90 };
      assert.deepEqual(LY.placeCard({ ...i, above: false }), LY.placeCard(i), `layout ${seed}`);
      assert.deepEqual(LY.placeCard({ ...i, above: undefined }), LY.placeCard(i), `layout ${seed}`);
    }
  });
  it('the host asks for it only on a scrolling page, for the part a card LIGHTS, when that part is taller than the screen', () => {
    assert.match(HOST_CODE, /const pageH = useWalkPageHeight\(\);/);
    assert.match(
      HOST_CODE,
      /const tallPart = pageScrolls && !tapFirst && !readOnly && \(tapInTall \|\| tallerThanScreen\(placeLit\[0\]\?\.rect\.h \?\? 0, viewH\)\);/,
    );
    assert.match(HOST_CODE, /const viewH = pageH != null \? pageH - insets\.bottom : null;/);
    assert.match(HOST_CODE, /primary: tapFirst \?\? \(readOnly \? null : \(placeLit\[0\]\?\.rect \?\? null\)\),\s+above: tallPart,/);
    assert.equal(HOST_CODE.split('above:').length - 1, 1, 'one place');
    assert.equal(HOST_CODE.split('tallPart').length - 1, 2, 'made once, used once');
  });
  it('with no scrolling page (every rack page, LabShell) the page height is null, so nothing is ever tall', () => {
    const hook = REVEAL.slice(REVEAL.indexOf('export function useWalkPageHeight'), REVEAL.indexOf('export function RevealCard'));
    assert.match(hook, /const api = useContext\(Ctx\);/);
    assert.match(hook, /if \(!api\) return undefined;/);
    assert.match(hook, /return api \? h : null;/);
    // Read when the host mounts and when the window changes size: never from a scroll.
    assert.match(hook, /\}, \[api, win\.width, win\.height\]\);/);
    assert.doesNotMatch(hook, /position\(\)|onScroll/);
    // A 1 pt re-reading keeps the value held (the phone's pixel grid, rack/wellChrome.ts).
    assert.match(hook, /setH\(\(was\) => \(was != null && Math\.abs\(was - now\) <= 1 \? was : now\)\);/);
  });
  it('the arithmetic of the scroll itself is untouched: a card under a tall part still shows with the part’s foot', () => {
    const VIEW = { top: 130, bottom: 812 };
    assert.equal(2200 - RD.revealDelta(VIEW, { top: 2000, bottom: 2200 }, { top: 1000, bottom: 1990 }), 812 - 12);
    assert.equal(2000 - RD.revealDelta(VIEW, { top: 2000, bottom: 2200 }, { top: 2210, bottom: 3400 }), 130 + 12);
    assert.equal(RD.revealDelta(VIEW, { top: 300, bottom: 500 }, { top: 180, bottom: 290 }), 0);
  });
});

describe('E6 · 4. the phone fix of 2026-12-15 still holds: one scroll per chase, and only the guide’s own page', () => {
  it('a card that follows the screen is found after one scroll and asks for no more', () => {
    assert.equal(RD.revealChased(null, { at: 0, top: 500 }), false);
    assert.equal(RD.revealChased({ at: 0, top: 500 }, { at: 206, top: 500 }), true);
    assert.equal(RD.revealChased({ at: 0, top: 500 }, { at: 206, top: 294 }), false, 'a card that is part of the page moves with it');
    const card = REVEAL.slice(REVEAL.indexOf('export function RevealCard'), REVEAL.indexOf('export function ScreenFrame'));
    assert.match(card, /if \(chased\.current\) return 'done' as const;/);
    assert.match(card, /if \(revealChased\(lastLook\.current, now\)\) \{\s+chased\.current = \{ key \};\s+return 'done' as const;/);
  });
  it('the page still marks its content as one page for the guide’s regions', () => {
    assert.match(REVEAL, /<GuideRegionScope\.Provider value=\{value\}>\{children\}<\/GuideRegionScope\.Provider>/);
    assert.match(HOST_CODE, /const regionScope = useContext\(GuideRegionScope\);/);
  });
});

// ───────────────────────────────────────────────────────────────── F6 ──

/** A value that makes one leaf hold. */
function holdValue(r: Rule): Val {
  if ('eq' in r) return r.eq;
  if ('near' in r) return r.near;
  if ('show' in r && r.show != null) return r.show;
  if ('lt' in r) return r.lt - Math.max(1, Math.abs(r.lt) * 0.5);
  return r.min ?? r.max;
}
/** The state after every plain leaf of the rule is set right (a `seq` is left alone). */
function satisfied(rule: Rule, s: State): State {
  if ('all' in rule) return rule.all.reduce((acc: State, r: Rule) => satisfied(r, acc), s);
  if ('seq' in rule || 'event' in rule) return s;
  if ('tray' in rule) return { ...s, tray: rule.tray };
  if ('state' in rule) return { ...s, [rule.state]: rule.eq === undefined ? true : rule.eq };
  return E.leafHolds(rule, s) ? s : { ...s, [rule.param]: holdValue(rule) };
}
const hasKind = (r: Rule, k: 'seq' | 'event'): boolean => ('all' in r ? r.all.some((x: Rule) => hasKind(x, k)) : 'seq' in r ? k === 'seq' || r.seq.some((x: Rule) => hasKind(x, k)) : k in r);
const fullRule = (step: Step): Rule => {
  const reqs = (step.requires ?? []).map((r) => r.rule);
  return reqs.length ? { all: [...reqs, step.done] } : step.done;
};

describe('F6 · 1. when a step is "already right"', () => {
  it('every setting the rule asks for holds, and it has no sequence', () => {
    const s = { fdbk: 0, time: 80, source: 'click', playing: false };
    assert.equal(E.showMeAlreadyRight({ all: [{ param: 'fdbk', eq: 0 }, { param: 'time', near: 80 }] }, s), true);
    assert.equal(E.showMeAlreadyRight({ param: 'time', near: 80 }, { time: 83 }), true, 'inside the tolerance');
    assert.equal(E.showMeAlreadyRight({ param: 'time', near: 80 }, { time: 90 }), false);
    assert.equal(E.showMeAlreadyRight({ all: [{ state: 'source', eq: 'click' }, { param: 'fdbk', eq: 0 }] }, s), true);
    assert.equal(E.showMeAlreadyRight({ all: [{ all: [{ param: 'fdbk', eq: 0 }] }, { param: 'time', min: 60, max: 100 }] }, s), true, 'a nested all');
  });
  it('never while anything is still missing: ▶, the source, one value of several', () => {
    const s = { fdbk: 0, time: 80, source: 'click', playing: false };
    assert.equal(E.showMeAlreadyRight({ all: [{ param: 'fdbk', eq: 0 }, { state: 'playing' }] }, s), false);
    assert.equal(E.showMeAlreadyRight({ all: [{ state: 'source', eq: 'pink' }, { param: 'fdbk', eq: 0 }] }, s), false);
    assert.equal(E.showMeAlreadyRight({ all: [{ param: 'fdbk', eq: 0 }, { param: 'time', near: 500 }] }, s), false);
  });
  it('never for a sequence (it is something to go through) and never for an event', () => {
    const s = { fdbk: 0.75, time: 500, 'event:answered': 3 };
    assert.equal(E.showMeAlreadyRight({ seq: [{ param: 'fdbk', eq: 0.25 }, { param: 'fdbk', eq: 0.75 }] }, s), false);
    assert.equal(E.showMeAlreadyRight({ all: [{ param: 'time', near: 500 }, { seq: [{ param: 'fdbk', eq: 0.75 }] }] }, s), false);
    assert.equal(E.showMeAlreadyRight({ event: 'answered' }, s), false);
  });
});

// ── every guide ──

const RACK: [lab: string, file: string, name: string, start: State][] = [
  ['Compression', 'walks/compressionWalk.ts', 'COMPRESSION_WALK', { thresh: -40, ratio: 4, attack: 0.5, release: 30, makeup: 0, source: 'burst', playing: false, tempo: 120 }],
  ['Gate', 'walks/gateWalk.ts', 'GATE_WALK', { thresh: -35, range: -40, hold: 0, rls: 100, source: 'burst', playing: false, tempo: 90 }],
  ['Limiter', 'walks/limiterWalk.ts', 'LIMITER_WALK', { ceiling: -25, rls: 30, source: 'burst', playing: false, tempo: 120 }],
  ['Chorus', 'walks/chorusWalk.ts', 'CHORUS_WALK', { rate: 0.5, depth: 0.5, delay: 20, mix: 0.5, source: 'sine', playing: false, tempo: 0 }],
  ['Flanger', 'walks/flangerWalk.ts', 'FLANGER_WALK', { center: 2, rate: 0.2, depth: 0.5, fdbk: 0.4, mix: 0.5, source: 'pink', playing: false, tempo: 0 }],
  ['Phaser', 'walks/phaserWalk.ts', 'PHASER_WALK', { center: 1000, stages: 4, rate: 0.3, depthsweep: 0.5, res: 0.3, source: 'pink', playing: false, tempo: 0 }],
  ['Distortion', 'walks/distortionWalk.ts', 'DISTORTION_WALK', { drive: 24, type: 0, oversampling: 1, mix: 1, source: 'sine', srcHz: 220, playing: false, tempo: 0 }],
  ['Reverb', 'walks/reverbWalk.ts', 'REVERB_WALK', { playing: false, source: 'click', tempo: 60, rt60: 1.5, predly: 20, damp: 5500, mix: 0.35 }],
  ['EQ', 'walks/eqWalk.ts', 'EQ_WALK', { playing: false, source: 'pink', tempo: 0, freq: 1000, type: 1, gain: 6, q: 1.4 }],
  ['Phase', 'walks/phaseWalk.ts', 'PHASE_WALK', { delayr: 0, flipr: 0, listen: 0, source: 'sine', playing: false, tempo: 0 }],
  ['Stereo', 'walks/stereoWalk.ts', 'STEREO_WALK', { width: 100, pan: 0, bass: 0, monocheck: 0, source: 'pink', monoSource: false, srcHz: 0, playing: false, tempo: 0 }],
  ['Delay', 'fxWalks.ts', 'DELAY_WALK', { time: 250, fdbk: 0, mix: 0.5, pingpong: 0, repeatdamping: 6000, playing: false, source: 'click', tempo: 120 }],
];

type Guide = { lab: string; walk: Walk; setters: Set<string>; start?: State; shipped: boolean };
const GUIDES: Guide[] = [];
for (const [lab, file, name, start] of RACK) {
  const walk = (await import(`../src/screens/lab/${file}`))[name] as Walk;
  // A rack lab hands the guide a setter for every dock control, the source, MONO / STEREO and the source's
  // frequency (FxLabScreen.tsx walkSetters): every control a rule names. ▶ never has one.
  const names = new Set<string>(['source', 'monoSource', 'srcHz']);
  for (const s of walk.steps) if (s.done) for (const p of E.ruleParams(fullRule(s))) if (p !== 'playing') names.add(p);
  GUIDES.push({ lab, walk, setters: names, start, shipped: true });
}
/** The setters a page hands its guide, read from the page's own source. */
function pageSetters(file: string): Set<string> {
  const src = code(file);
  const at = src.indexOf('const walkSetters = useMemo<WalkSetters>(');
  if (at < 0) return new Set();
  const block = src.slice(at, src.indexOf('const walk: WalkBinding', at));
  return new Set([...block.matchAll(/^ {6}(\w+): \{/gm)].map((m) => m[1]));
}
const G = (await import('../src/screens/lab/grounding/pages/groundingGuides.ts')).GROUNDING_WALKS as Record<number, Walk>;
const S = (await import('../src/screens/lab/safety/pages/safetyGuides.ts')).SAFETY_WALKS as Record<number, Walk>;
const pad = (n: number) => String(n).padStart(2, '0');
for (const k of Object.keys(G).map(Number).sort((a, b) => a - b)) {
  const file = `src/screens/lab/grounding/pages/Lesson${pad(k)}Page.tsx`;
  GUIDES.push({ lab: `Grounding L${k}`, walk: G[k], setters: existsSync(join(ROOT, file)) ? pageSetters(file) : new Set(), shipped: false });
}
for (const k of Object.keys(S).map(Number).sort((a, b) => a - b)) {
  const file = `src/screens/lab/safety/pages/SafetyLesson${pad(k)}Page.tsx`;
  GUIDES.push({ lab: `Safety L${k}`, walk: S[k], setters: existsSync(join(ROOT, file)) ? pageSetters(file) : new Set(), shipped: false });
}
const guide = (lab: string) => GUIDES.find((g) => g.lab === lab)!;
guide('Grounding L1').start = { volts: 9, resistance: 220, switch: 'open', view: 'circuit', short: false };

const settersOf = (g: Guide) => Object.fromEntries([...g.setters].map((n) => [n, { set: () => {} }]));
/** "Show me" is offered on this step (WalkthroughHost canShow). */
const offered = (g: Guide, s: Step) => !!s.done && E.ruleShowable(s.done, settersOf(g));
/** A step the new line can reach: Show me is offered, and its rule can hold with nothing left to go through. */
const reachable = (g: Guide, s: Step) => offered(g, s) && !hasKind(fullRule(s), 'seq') && !hasKind(fullRule(s), 'event');

describe('F6 · 2. Show me never changes a setting that is already right, in any guide', () => {
  it('the guides are all here: twelve shipped rack labs, Grounding 1 to 12, Safety 1 to 15', () => {
    assert.equal(GUIDES.filter((g) => g.shipped).length, 12);
    assert.deepEqual(GUIDES.filter((g) => g.lab.startsWith('Grounding')).map((g) => g.lab), Array.from({ length: 12 }, (_, i) => `Grounding L${i + 1}`));
    assert.deepEqual(GUIDES.filter((g) => g.lab.startsWith('Safety')).map((g) => g.lab), Array.from({ length: 15 }, (_, i) => `Safety L${i + 1}`));
    for (const g of GUIDES) assert.ok(g.walk.steps.length >= 4, g.lab);
  });
  it('the pages’ setters are read from the pages (Lesson 1: VOLTS, RESISTANCE, SWITCH, VIEW; the card lessons: none)', () => {
    assert.deepEqual([...guide('Grounding L1').setters].sort(), ['resistance', 'switch', 'view', 'volts']);
    assert.deepEqual([...guide('Grounding L4').setters], []);
    assert.deepEqual([...guide('Grounding L5').setters], []);
    assert.deepEqual([...guide('Grounding L8').setters].sort(), ['paths', 'scenario']);
    assert.deepEqual([...guide('Safety L7').setters].sort(), ['condition', 'half_width', 'offset']);
    assert.deepEqual([...guide('Safety L1').setters], []);
  });
  for (const g of GUIDES) {
    it(`${g.lab}: with a step’s settings right, its plan is empty (no setter is called); with a sequence, it is never "already right"`, () => {
      for (const s of g.walk.steps) {
        if (!s.done) continue;
        const rule = fullRule(s);
        const right = satisfied(rule, { ...(g.start ?? {}) });
        if (hasKind(rule, 'seq') || hasKind(rule, 'event')) {
          assert.equal(E.showMeAlreadyRight(rule, right), false, `${s.id}`);
          continue;
        }
        assert.equal(E.showMeAlreadyRight(rule, right), true, `${s.id}: the rule holds`);
        assert.deepEqual(E.showMePlan(rule, right), [], `${s.id}: nothing to set`);
        // …and the reverse, from the lab's own opening values where they are known: a plan with a move in it
        // is never "already right".
        if (g.start && E.showMePlan(rule, g.start).length) assert.equal(E.showMeAlreadyRight(rule, g.start), false, `${s.id}`);
      }
    });
  }
});

// ── the host's own judging, modelled with the engine's real parts ──

type Runner = ReturnType<typeof F.createWalkRunner>;
type Gate = ReturnType<typeof SG.createDoneGate>;
function session(g: Guide, state: State, stepIndex: number) {
  const items = F.walkItems(g.walk as never);
  const at = items.findIndex((it: { kind: string; n?: number }) => it.kind === 'step' && it.n === stepIndex + 1);
  const runner: Runner = F.createWalkRunner(g.walk as never, state as never, at, { deferDone: true });
  const gate: Gate = SG.createDoneGate(() => runner);
  return { runner, gate };
}
/**
 * One press of "Show me" as WalkthroughHost.showMe does it. `fixed` false = the engine as it was before F6.
 * A setter that sets the value already there reports no change, so nothing is judged for it.
 */
function pressShowMe(g: Guide, step: Step, state: State, gate: Gate, now: number, fixed = true): { state: State; res: string; set: string[] } {
  const rule = fullRule(step);
  const plan = E.showMePlan(rule, state);
  if (fixed && !plan.length && E.showMeAlreadyRight(rule, state)) return { state, res: gate.change(state as never, false, now), set: [] };
  let s = state;
  let res = 'none';
  const set: string[] = [];
  for (const mv of plan) {
    if (!g.setters.has(mv.param)) continue;
    set.push(mv.param);
    if (Object.is(s[mv.param], mv.value)) continue;
    s = { ...s, [mv.param]: mv.value };
    const r = gate.change(s as never, false, now);
    if (r === 'done') res = 'done';
  }
  return { state: s, res, set };
}
/** The student does the step by hand: each plain value in turn, then ▶, then a sequence in its order. */
function doByHand(step: Step, state: State, gate: Gate, now: number): { state: State; res: string } {
  const rule = fullRule(step);
  let s = state;
  let res = 'none';
  const change = (k: string, v: Val) => {
    if (Object.is(s[k], v)) return;
    s = { ...s, [k]: v };
    if (gate.change(s as never, false, now) === 'done') res = 'done';
  };
  const visit = (r: Rule, inSeq: boolean, pass: 'plain' | 'seq' | 'play') => {
    if ('all' in r) return r.all.forEach((k: Rule) => visit(k, inSeq, pass));
    if ('seq' in r) return pass === 'seq' ? r.seq.forEach((k: Rule) => visit(k, true, 'plain')) : undefined;
    if (pass === 'seq' && !inSeq) return undefined;
    if ('state' in r) {
      const play = r.state === 'playing';
      if ((pass === 'play') !== play) return undefined;
      return change(r.state, r.eq === undefined ? true : r.eq);
    }
    if (pass === 'play' || !('param' in r)) return undefined;
    if (!inSeq && E.leafHolds(r, s)) return undefined;
    return change(r.param, holdValue(r));
  };
  visit(rule, false, 'plain');
  visit(rule, false, 'play');
  visit(rule, false, 'seq');
  return { state: s, res };
}

const BEAT = SG.DONE_BEAT_MS;

describe('F6 · 3. an already-right step: nothing completes by itself, and Show me now completes it', () => {
  for (const g of GUIDES) {
    const steps = g.walk.steps.map((s, i) => ({ s, i })).filter(({ s }) => reachable(g, s));
    if (!steps.length) continue;
    it(`${g.lab}: ${steps.length} step(s)`, () => {
      for (const { s, i } of steps) {
        const right = satisfied(fullRule(s), { ...(g.start ?? {}) });
        // The step appears with its settings already right: it does not flip by itself (the rule of evaluate.ts).
        const { runner, gate } = session(g, right, i);
        const before = runner.view() as { kind: string; n: number };
        assert.equal(before.kind, 'do');
        assert.equal(before.n, i + 1);
        assert.equal(runner.pending(), false, `${s.id}: not judged when it appears`);
        assert.equal(runner.doneOnArrival(), false, `${s.id}: only ▶ counts on arrival, and this step never asks for ▶`);
        // BEFORE F6: Show me set nothing, nothing changed, the step waited.
        const old = pressShowMe(g, s, right, gate, 1000, false);
        assert.deepEqual([old.res, old.set, old.state], ['none', [], right], `${s.id}: the fault`);
        assert.equal(runner.pending(), false);
        // NOW: it is judged, with the beat, and no setting is touched.
        const now = pressShowMe(g, s, right, gate, 1000);
        assert.deepEqual([now.res, now.set], ['done', []], `${s.id}`);
        assert.equal(now.state, right, `${s.id}: the very same values`);
        assert.equal(runner.pending(), true, 'the beat holds the card');
        assert.equal(gate.tick(1000 + BEAT - 1), false);
        assert.equal(gate.tick(1000 + BEAT), true, 'then the card changes');
        const after = runner.view() as { kind: string; n?: number; done?: boolean; notice?: { n: number; done: boolean } };
        if (s.needsSound) assert.deepEqual([after.kind, after.n, after.done], ['listen', i + 1, true], `${s.id}`);
        else assert.deepEqual([after.notice?.n, after.notice?.done], [i + 1, true], `${s.id}: its own DONE card, really done`);
      }
    });
  }
  it('after ‹ BACK to a step just done with Show me (the common way to meet one): the second press completes it too', () => {
    const g = guide('Delay');
    const i = g.walk.steps.findIndex((s) => s.id === 'delay.slapback');
    const at = satisfied(fullRule(g.walk.steps[i - 1]), { ...g.start, playing: true });
    const { runner, gate } = session(g, at, i);
    const first = pressShowMe(g, g.walk.steps[i], at, gate, 0);
    assert.deepEqual(first.set, ['time'], 'the first press moves TIME (FDBK is 0 already and is left alone)');
    assert.equal(first.res, 'done');
    assert.equal(gate.tick(BEAT), true);
    assert.equal((runner.view() as { n: number }).n, i + 2);
    runner.back();
    gate.reset();
    assert.equal((runner.view() as { n: number }).n, i + 1);
    assert.equal(runner.pending(), false, 'back on the step, its settings still right: it waits');
    const again = pressShowMe(g, g.walk.steps[i], first.state, gate, 5000);
    assert.deepEqual([again.res, again.set], ['done', []]);
    assert.equal(gate.tick(5000 + BEAT), true);
    assert.equal((runner.view() as { n: number }).n, i + 2);
  });
  it('a finger on the slider: not judged until it lifts, exactly as for any change', () => {
    const g = guide('Delay');
    const i = g.walk.steps.findIndex((s) => s.id === 'delay.damping');
    const right = satisfied(fullRule(g.walk.steps[i]), { ...g.start });
    const { runner, gate } = session(g, right, i);
    assert.equal(gate.change(right as never, true, 0), 'held');
    assert.equal(runner.pending(), false);
  });
});

describe('F6 · 4. the wiring in the host', () => {
  const show = HOST_CODE.slice(HOST_CODE.indexOf('const showMe = useCallback('), HOST_CODE.indexOf('useEffect(() => clearShow, []);'));
  it('the already-right press is judged by the effect that judges every change, and returns before any setter', () => {
    assert.match(
      show,
      /const plan = showMePlan\(reqs\.length \? \{ all: \[\.\.\.reqs, step\.done\] \} : step\.done, stateRef\.current\);\s+if \(!plan\.length && showMeAlreadyRight\(reqs\.length \? \{ all: \[\.\.\.reqs, step\.done\] \} : step\.done, stateRef\.current\)\) \{\s+setArrival\(\(n\) => n \+ 1\);\s+return;\s+\}\s+let t0 = 0;/,
    );
    assert.ok(show.indexOf('setArrival') < show.indexOf('setter.set('), 'before the loop that sets');
    // The effect: `arrival` is one of the things it runs for, and it judges with the state on screen.
    assert.match(HOST_CODE, /const res = g\.change\(state, draggingRef\.current, Date\.now\(\)\);/);
    assert.match(HOST_CODE, /\}, \[state, dragging, arrival, poke, bump, lightTouch, noteUsed, walk, endBeat\]\);/);
  });
  it('RATCHET: nothing else in the host starts a judging: ▶ already on, and this', () => {
    assert.equal(HOST_CODE.split('setArrival(').length - 1, 2);
    assert.match(HOST_CODE, /if \(runnerRef\.current\?\.doneOnArrival\(\)\) setArrival\(\(n\) => n \+ 1\);/);
    assert.equal(HOST_CODE.split('showMeAlreadyRight(').length - 1, 1);
  });
  it('RATCHET: the rest of Show me is word for word what it was (what it sets first, the glide, the gap)', () => {
    assert.match(show, /if \(!step\.done\) return;\s+clearShow\(\);\s+const reqs = \(step\.requires \?\? \[\]\)\.map\(\(r\) => r\.rule\);/);
    assert.match(
      show,
      /let t0 = 0;\s+for \(const mv of plan\) \{\s+const setter = setters\[mv\.param\];\s+if \(!setter\) continue;\s+const from = stateRef\.current\[mv\.param\];\s+if \(setter\.slider && motion && typeof mv\.value === 'number' && typeof from === 'number'\) \{\s+for \(let k = 1; k <= SHOW_GLIDE_STEPS; k\+\+\) \{\s+const v = k === SHOW_GLIDE_STEPS \? mv\.value : from \+ \(\(mv\.value - from\) \* k\) \/ SHOW_GLIDE_STEPS;\s+showTimers\.current\.push\(setTimeout\(\(\) => setter\.set\(v\), t0 \+ \(SHOW_GLIDE_MS \* k\) \/ SHOW_GLIDE_STEPS\)\);\s+\}\s+t0 \+= SHOW_GLIDE_MS \+ SHOW_GAP_MS;\s+\} else \{\s+showTimers\.current\.push\(setTimeout\(\(\) => setter\.set\(mv\.value\), t0\)\);\s+t0 \+= SHOW_GAP_MS;\s+\}\s+\}\s+\},\s+\[setters, motion\],/,
    );
    // When it is offered, and that it never shows under a NOTICE, are untouched.
    assert.match(HOST_CODE, /const canShow = view\.kind === 'do' && step\?\.done != null && ruleShowable\(step\.done, setters\);/);
    assert.match(HOST_CODE, /idle=\{idle && view\.kind === 'do' && view\.notice == null\}/);
  });
  it('RATCHET: the engine’s own parts are untouched: the plan, the checker, the runner, the beat', () => {
    const ev = code('src/features/lab/walkthrough/evaluate.ts');
    // showMePlan still skips a leaf that holds and still plays every value of a sequence.
    assert.match(ev, /if \(r\.eq !== undefined && !leafHolds\(r, s\)\) out\.push\(\{ param: r\.state, value: r\.eq \}\);/);
    assert.match(ev, /if \(!inSeq && leafHolds\(r, s\)\) return;\s+out\.push\(\{ param: r\.param, value: v \}\);/);
    // A rule is still never judged when its step appears.
    assert.match(ev, /\/\/ Priming never completes a sequence by itself\.|if \(k >= n\) k = n - 1;/);
    assert.match(ev, /return \{ prime: \(\) => \{\}, update: \(s\) => leafHolds\(rule, s\), passed: \(\) => \[\] \};/);
    const flow = code('src/features/lab/walkthrough/flow.ts');
    assert.doesNotMatch(flow, /showMeAlreadyRight/);
    assert.match(flow, /if \(!check \|\| listening \|\| pending\) return false;\s+if \(check\.update\(s\)\) \{\s+if \(opts\?\.deferDone\) pending = true;\s+else done\(\);\s+return true;\s+\}\s+return false;/);
    const segue = code('src/features/lab/walkthrough/segue.ts');
    assert.doesNotMatch(segue, /showMeAlreadyRight/);
    assert.match(segue, /if \(dragging\) return 'held';\s+if \(!r\.setState\(s\)\) return 'none';\s+due = now \+ beatMs;\s+return 'done';/);
  });
});

describe('F6 · 5. RATCHET: every other press of Show me, and every step done by hand, goes exactly as before', () => {
  for (const g of GUIDES.filter((x) => x.start)) {
    it(`${g.lab}: walked from its opening values, each step first by Show me where it is offered, then by hand`, () => {
      for (const how of ['show', 'hand'] as const) {
        let state: State = { ...g.start };
        const { runner, gate } = session(g, state, 0);
        let t = 0;
        g.walk.steps.forEach((s, i) => {
          const v = runner.view() as { kind: string; n: number };
          assert.deepEqual([v.kind, v.n], ['do', i + 1], `${g.lab} ${how}: on step ${i + 1}`);
          if (!s.done) return runner.next();
          const rule = fullRule(s);
          const useShow = how === 'show' && offered(g, s);
          if (useShow) {
            // On the straight path no step is already right, so the new line is never reached…
            assert.equal(E.showMeAlreadyRight(rule, state), false, `${s.id}: not already right on the straight path`);
            // …and the engine as it was and the engine as it is make the same moves and reach the same end.
            const twin = session(g, state, i);
            const was = pressShowMe(g, s, state, twin.gate, t, false);
            const is = pressShowMe(g, s, state, gate, t);
            assert.deepEqual(is, was, `${s.id}: the same press`);
            assert.deepEqual(is.set, E.showMePlan(rule, state).filter((m: { param: string }) => g.setters.has(m.param)).map((m: { param: string }) => m.param));
            assert.equal(is.res, 'done', `${s.id}: Show me finishes the step`);
            state = is.state;
          } else {
            const r = doByHand(s, state, gate, t);
            assert.equal(r.res, 'done', `${s.id}: done by hand`);
            state = r.state;
          }
          assert.equal(runner.pending(), true);
          t += BEAT;
          assert.equal(gate.tick(t), true);
          if ((runner.view() as { kind: string }).kind === 'listen') runner.next();
          t += 100;
        });
        assert.equal((runner.view() as { kind: string }).kind, 'free', `${g.lab} ${how}: the end card`);
      }
    });
  }
});

/**
 * 6. THE LIST (the owner's "check every lab's guide"): every step the new line can reach. "Show me" is offered
 * there, and the step's rule is a plain setting (no sequence to go through, no ▶), so it can already be right
 * when the step appears: after ‹ BACK to it, after a jump to it from the Guide me list, or when the student had
 * set it before. Every other step is untouched by F6: a step with a sequence always has something for Show me
 * to play, and a step with no Show me (▶, a card choice, a pick with an answer) never reaches the line.
 * A guide whose steps change must be looked at again: this list fails first.
 */
const REACH: Record<string, string[]> = {
  Compression: ['compression.makeup'],
  Gate: [],
  Limiter: ['limiter.lower', 'limiter.raise', 'limiter.lookahead'],
  Chorus: ['chorus.fast', 'chorus.back'],
  Flanger: [],
  Phaser: [],
  Distortion: ['distortion.clip', 'distortion.parallel'],
  Reverb: [],
  EQ: ['eq.narrow', 'eq.highpass'],
  Phase: ['phase.flip', 'phase.delay', 'phase.undo', 'phase.clear'],
  Stereo: ['stereo.fold', 'stereo.pan'],
  Delay: ['delay.slapback', 'delay.quarter', 'delay.pingpong', 'delay.damping'],
  'Grounding L1': ['ge.01.close_switch', 'ge.01.set_100_ohms', 'ge.01.set_6v', 'ge.01.set_12v', 'ge.01.open_switch', 'ge.01.view_ac_dc'],
  'Grounding L6': ['ge.06.noise_100', 'ge.06.mismatch_5', 'ge.06.source_impedance_balanced'],
  'Grounding L7': ['ge.07.tap_a_standard', 'ge.07.tap_b_one_end', 'ge.07.tap_c_transformer', 'ge.07.tap_phantom_powered', 'ge.07.tap_phantom_pin1_open'],
  'Grounding L8': ['ge.08.tap_healthy', 'ge.08.tap_susceptible', 'ge.08.tap_isolator', 'ge.08.tap_second_path', 'ge.08.tap_radio'],
  'Grounding L10': ['ge.10.pick_power_line_hum', 'ge.10.region_50', 'ge.10.pick_buzz', 'ge.10.compare_ripple', 'ge.10.pick_room_hum'],
};

describe('F6 · 6. the list: every step the new line can reach, per lab', () => {
  it('frozen: a guide whose steps change is looked at again', () => {
    const now: Record<string, string[]> = {};
    for (const g of GUIDES) {
      const ids = g.walk.steps.filter((s) => reachable(g, s)).map((s) => s.id ?? s.do);
      if (ids.length || g.shipped) now[g.lab] = ids;
    }
    assert.deepEqual(now, REACH);
  });
  it('the four shipped labs with none (Gate, Flanger, Phaser, Reverb): every step with Show me there has a sequence', () => {
    for (const lab of ['Gate', 'Flanger', 'Phaser', 'Reverb']) {
      const g = guide(lab);
      for (const s of g.walk.steps.filter((x) => offered(g, x))) assert.equal(hasKind(fullRule(s), 'seq'), true, `${s.id}`);
    }
  });
  it('a sequence always gives Show me something to do: two values or more, and no two in a row the same', () => {
    const seqs = (r: Rule): Rule[] => ('all' in r ? r.all.flatMap(seqs) : 'seq' in r ? [r] : []);
    for (const g of GUIDES)
      for (const s of g.walk.steps.filter((x) => x.done))
        for (const q of seqs(s.done)) {
          assert.ok(q.seq.length >= 2, `${s.id}`);
          for (let k = 1; k < q.seq.length; k++) assert.notDeepEqual(q.seq[k], q.seq[k - 1], `${s.id}`);
        }
  });
  it('the card lessons hand the guide no setters, so Show me is never offered there (Grounding 2, 5, 9, 11, 12; Safety, all but 2 and 7)', () => {
    for (const g of GUIDES.filter((x) => !x.shipped && !x.setters.size)) assert.deepEqual(g.walk.steps.filter((s) => offered(g, s)), [], g.lab);
    // Safety 2 and 7, Grounding 3: each step with Show me… has none: their rules also ask for something only the learner sets.
    for (const lab of ['Safety L2', 'Safety L7', 'Grounding L3', 'Grounding L4']) assert.deepEqual(guide(lab).walk.steps.filter((s) => reachable(guide(lab), s)), [], lab);
  });
});

describe('F6 · 7. no new learner text', () => {
  it('the card’s words for Show me and Skip are the same two', () => {
    assert.match(HOST, /showMe: 'Show me',/);
    assert.match(HOST, /accessibilityLabel="Show me: set it for me">/);
    assert.equal(HOST.split("'Show me'").length - 1, 1);
  });
});

describe('a tall spot that HOLDS its tap target is placed as a tall part (Electronics Workbench Lesson 18, 2026-12-15)', () => {
  it('rectHolds: inside, edge with one point of slack, and outside', () => {
    const spot = { x: 0, y: 100, w: 375, h: 693 };
    assert.equal(LY.rectHolds(spot, { x: 10, y: 290, w: 355, h: 500 }), true, 'the card at the foot of the block');
    assert.equal(LY.rectHolds(spot, { x: 0, y: 100, w: 375, h: 693.5 }), true, 'rounding');
    // seen on screen: the card (tap target, padded by TAP_PAD = 7) fills the block's width, 2539..3039 in a block 2339..3032
    assert.equal(LY.rectHolds({ x: 16, y: 2339, w: 343, h: 693 }, { x: 9, y: 2539, w: 357, h: 500 }), true, 'Lesson 18 as measured');
    assert.equal(LY.rectHolds(spot, { x: 0, y: 100, w: 375, h: 702 }), false, 'past the slack');
    assert.equal(LY.rectHolds(spot, { x: 10, y: 700, w: 355, h: 200 }), false, 'runs past the foot');
    assert.equal(LY.rectHolds(spot, { x: 10, y: 40, w: 50, h: 50 }), false, 'above the spot');
  });
  it('spotLeadsToTap: Lesson 18’s block yes; a long list with its target far down no (the card stays beside it)', () => {
    const VIEW = 682;
    assert.equal(LY.spotLeadsToTap({ x: 0, y: 100, w: 375, h: 693 }, { x: 10, y: 293, w: 355, h: 500 }, VIEW), true, 'Lesson 18: target 193 pt under the top');
    assert.equal(LY.spotLeadsToTap({ x: 0, y: 0, w: 375, h: 3450 }, { x: 10, y: 1500, w: 355, h: 120 }, VIEW), false, 'Grounding Lesson 5: a card far down the list');
    assert.equal(LY.spotLeadsToTap({ x: 0, y: 0, w: 375, h: 3450 }, { x: 10, y: 60, w: 355, h: 120 }, VIEW), true, 'the first card of a list: its top shows anyway');
    assert.equal(LY.spotLeadsToTap({ x: 0, y: 0, w: 375, h: 900 }, { x: 10, y: 341, w: 355, h: 120 }, VIEW), true, 'exactly half a screen');
    assert.equal(LY.spotLeadsToTap({ x: 0, y: 0, w: 375, h: 900 }, { x: 10, y: 342, w: 355, h: 120 }, VIEW), false);
  });
  it('the host drops the tap target from placement only then, so the card goes above and the spot’s top shows', () => {
    assert.match(
      HOST_CODE,
      /const tapInTall =\s+!!tapRect && !readOnly && !!placeLit\[0\] && viewH != null && tallerThanScreen\(placeLit\[0\]\.rect\.h \+ CARD_MIN_H \+ CARD_GAP, viewH\) && spotLeadsToTap\(placeLit\[0\]\.rect, tapRect, viewH\);/,
    );
    assert.match(HOST_CODE, /const tapFirst: Rect \| null = tapInTall \? null : tapRect;/);
    // Lesson 18 step 4 at 375 x 812 (Electronics session, visible pane): a 647 pt spot fits alone in 682 but not with
    // a card (647 + 160 + 8 = 815), so it counts; the card height is the fixed minimum, never the measured one
    assert.equal(RD.tallerThanScreen(647 + LY.CARD_MIN_H + LY.CARD_GAP, 682), true);
    assert.equal(RD.tallerThanScreen(450 + LY.CARD_MIN_H + LY.CARD_GAP, 682), false, 'a spot that fits with its card keeps the old placement');
    assert.doesNotMatch(HOST_CODE, /tapInTall[^;]*cardH/, 'never the measured card height');
    // the page reveal is told no tap target then (`must`), so it shows the card and the spot's top
    assert.match(HOST_CODE, /must=\{tapFirst\}/);
    // a tap target never sits under the card: the keep-out still lists every tap target
    assert.match(HOST_CODE, /cardKeepOut\(\{/);
  });
});
