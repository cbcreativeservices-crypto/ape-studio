/**
 * Guided walkthrough — WAVE 0 ratchets: the Delay pilot's content and the
 * house rules the engine must keep (owner plan 2026-11-29, section 9; H2, H3,
 * H7, H8, H9, H10; the dimming ruling).
 *
 *   1. content: every step has a unique id; every anchor names a real dock
 *      key / readout / spot of the Delay EXPLORE page (checked against the
 *      fxLabConfigs.tsx delayConfig source); every done target can be
 *      reached (inside the fader's range, or one of the key's choices);
 *      NEEDS SOUND steps wait on NEXT; every DO step has a done rule;
 *   2. budgets: DO ≤ 160, NOTICE ≤ 200, WHY ≤ 240 across ALL labs' steps,
 *      Tour line ≤ 120; no "N of total"; glass boxes inside 0–1;
 *   3. H7: every control, readout and the display on the page is introduced
 *      by a Tour card or a step that names it;
 *   4. H10: every rule "Show me" can do has a setter the page really hands
 *      over; ▶ never has one;
 *   5. the house rules in the source: the store is createLocalStore (no
 *      AsyncStorage in walkthrough/); the dim never takes a touch; no native
 *      Modal; no InteractionManager; no raw Alert; the pulse rides
 *      useDecorativeMotion; dim is not lock; the auto-start goes through the
 *      Screen Guide host's gates (Low-Light / kill switch); one popup per
 *      visit (the intro card does not also show); EXPLORE only;
 *   6. the shared-shell wording ratchet (D41): the header ⓘ now opens the
 *      Guide me popup on a page with a walk.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('.') && !/\.[cm]?[jt]sx?$/.test(specifier)) {
      const candidate = new URL(specifier + '.ts', context.parentURL);
      if (existsSync(fileURLToPath(candidate))) return { url: candidate.href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const ROOT = process.cwd();
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
/** Source with comments stripped — a name in a comment proves nothing. */
const code = (p: string) => read(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');

const { DELAY_WALK, fxWalkFor } = await import('../src/screens/lab/fxWalks.ts');
const { LAB_LESSONS } = await import('../src/features/lab/guidedLessons/content.ts');
const E = await import('../src/features/lab/walkthrough/evaluate.ts');
const F = await import('../src/features/lab/walkthrough/flow.ts');
const T = await import('../src/features/lab/walkthrough/types.ts');

type Walk = typeof DELAY_WALK;
type Rule = NonNullable<Walk['steps'][number]['done']>;
const lower = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');
const asList = <X,>(a: X | X[] | undefined): X[] => (a == null ? [] : Array.isArray(a) ? a : [a]);

const CONFIGS = code('src/screens/lab/fxLabConfigs.tsx');
const DELAY = CONFIGS.slice(CONFIGS.indexOf('const delayConfig: FxLabConfig = {'), CONFIGS.indexOf('export const DelayLabScreen'));

/** The Delay page's controls by walk name (FxLabScreen fxWalkName: short ?? label). */
const PARAMS = [...DELAY.matchAll(/label: '([^']+)'(?:, short: '([^']+)')?, paramId: P\.(\w+)/g)].map((m) => ({ name: lower(m[2] ?? m[1]), id: m[3] }));
const GROUPS = [...DELAY.matchAll(/id: '([a-z]+)', label: '[A-Z]+', paramIds: \[([^\]]+)\]/g)].map((m) => ({ id: m[1], members: m[2] }));
const BEZEL = [...DELAY.matchAll(/\{ k: '([A-Z]+)', paramId: P\.\w+/g)].map((m) => lower(m[1]));
/** What each control can reach, read from the source and pinned here. */
const REACH: Record<string, { min: number; max: number } | number[]> = {
  time: { min: 80, max: 500 },
  fdbk: [0, 0.25, 0.5, 0.75],
  mix: [0.25, 0.5, 1.0],
  pingpong: [0, 1],
  repeatdamping: [2000, 6000, 20000],
};

describe('0. the page, read from the source', () => {
  it('the Delay controls by name, their dock keys, its readouts', () => {
    assert.deepEqual(PARAMS.map((p) => p.name), ['time', 'fdbk', 'mix', 'pingpong', 'repeatdamping']);
    assert.deepEqual(GROUPS.map((g) => g.id), ['color']);
    assert.deepEqual(BEZEL, ['time', 'fdbk', 'mix']);
    // The reach table matches the source.
    assert.match(DELAY, /fader: \{ min: 80, max: 500, log: true/);
    assert.match(DELAY, /choices: \[0, 0\.25, 0\.5, 0\.75\]\.map/);
    assert.match(DELAY, /\{ label: '25%', value: 0\.25 \},\s*\{ label: '50%', value: 0\.5 \},\s*\{ label: '100% WET', value: 1\.0/);
    assert.match(DELAY, /\{ label: 'OFF', value: 0 \},\s*\{ label: 'ON \(L↔︎R\)', value: 1 \}/);
    assert.match(DELAY, /\{ label: 'DARK 2k', value: 2000 \},\s*\{ label: 'TAPE 6k', value: 6000 \},\s*\{ label: 'OFF 20k', value: 20000 \}/);
    assert.match(DELAY, /sources: \[srcClick\(DELAY_BPM\)/);
  });
  it('Delay has its walk; labs not yet built have none (wave 1 batch A = reverb, chorus, flanger, own tests)', () => {
    assert.equal(fxWalkFor('delay'), DELAY_WALK);
    // Wave 1 builds each lab in its own file (walks/): a lab has no walk until
    // it is ready, and a ready walk is that lab's own EXPLORE walk.
    for (const id of ['eq', 'reverb', 'chorus', 'flanger', 'phaser', 'compression', 'gate', 'limiter', 'distortion', 'phase', 'stereo']) {
      const w = fxWalkFor(id);
      if (w) assert.equal(w.id, `${id}.explore`, `${id}: its own walk`);
    }
  });
});

/** Every anchor a Delay walk may use. */
function validAnchors(walk: Walk): Set<string> {
  const s = new Set<string>(['display', 'readouts', 'dock', 'lane', 'tray', 'play']);
  for (const p of PARAMS) {
    const grouped = GROUPS.some((g) => g.members.includes(`P.${p.id}`));
    if (grouped) s.add(`chip:${p.name}`);
    else {
      s.add(`key:${p.name}`);
      s.add(`lane:${p.name}`);
    }
  }
  for (const g of GROUPS) s.add(`key:${g.id}`);
  s.add('key:src');
  s.add('lane:src');
  for (const b of BEZEL) s.add(`bezel:${b}`);
  for (const g of Object.keys(walk.glass ?? {})) s.add(`glass:${g}`);
  // The reading-area spots FxLabScreen names with WalkAnchor.
  const screen = code('src/screens/lab/FxLabScreen.tsx');
  for (const m of screen.matchAll(/<WalkAnchor id="(well:[A-Za-z]+)"/g)) s.add(m[1]);
  return s;
}

describe('1. content (the Delay pilot)', () => {
  const walk = DELAY_WALK;
  const valid = validAnchors(walk);
  it('the Try steps are content.ts’s Delay steps, word for word, each with a unique id', () => {
    const src = LAB_LESSONS.delay.steps ?? [];
    assert.equal(walk.steps.length, 6);
    walk.steps.forEach((s: Walk['steps'][number], i: number) => {
      // The walk says `walkDo` where content.ts gives one (owner 2026-11-29:
      // never a fix-it line whose condition is already met).
      assert.equal(s.do, src[i].walkDo ?? src[i].do);
      assert.equal(s.notice, src[i].notice);
      assert.equal(s.why, src[i].why);
      assert.equal(s.id, src[i].id, 'the id is written in content.ts');
    });
    const ids = walk.steps.map((s: { id: string }) => s.id);
    assert.equal(new Set(ids).size, ids.length);
    for (const id of ids) assert.match(id, /^delay\.[a-z]+$/);
  });
  it('every anchor names a real key, readout or spot on this page', () => {
    for (const s of walk.steps) {
      for (const a of [...asList(s.anchor), ...asList(s.noticeAnchor)]) assert.ok(valid.has(a), `${s.id}: ${a}`);
    }
    for (const c of walk.tour) for (const a of [...asList(c.anchor), ...(c.introduces ?? [])]) assert.ok(valid.has(a), `${c.id}: ${a}`);
    for (const a of walk.introduces) assert.ok(valid.has(a), a);
  });
  it('every DO step has a done rule; every target can really be reached', () => {
    for (const s of walk.steps) {
      assert.ok(s.done, `${s.id}: a DO with no done rule`);
      for (const r of E.ruleLeaves(s.done as Rule)) {
        if ('state' in r) {
          assert.ok(['playing', 'source'].includes(r.state), `${s.id}: ${r.state}`);
          if (r.state === 'source') assert.equal(r.eq, 'click');
          continue;
        }
        assert.ok('param' in r, `${s.id}: unknown rule`);
        const reach = REACH[r.param];
        assert.ok(reach, `${s.id}: ${r.param} is not a control on this page`);
        const vals = [
          'eq' in r ? r.eq : undefined,
          'near' in r ? r.near : undefined,
          'min' in r ? r.min : undefined,
          'show' in r ? r.show : undefined,
        ].filter((v): v is number => typeof v === 'number');
        for (const v of vals) {
          if (Array.isArray(reach)) {
            if ('eq' in r || ('show' in r && r.show === v)) assert.ok(reach.includes(v), `${s.id}: ${r.param} ${v} is not a choice`);
          } else assert.ok(v >= reach.min && v <= reach.max, `${s.id}: ${r.param} ${v} outside ${reach.min}–${reach.max}`);
        }
        if ('near' in r) {
          assert.ok(Array.isArray(reach) === false, `${s.id}: "near" is for a slider; a choice key must be exact (H4)`);
        }
        if ('lt' in r && Array.isArray(reach)) assert.ok(reach.some((v) => v < r.lt), `${s.id}: nothing under ${r.lt}`);
      }
    }
  });
  it('step 3 "to the top": the NOTICE stays true (TIME ≥ 498 → the caption rounds to 120 BPM)', () => {
    const leaf = E.ruleLeaves(walk.steps[2].done as Rule).find((r: Rule) => 'param' in r && r.param === 'time') as { min: number };
    assert.equal(Math.round(60000 / leaf.min), 120);
  });
  it('NEEDS SOUND steps wait on NEXT; the others roll on by themselves (H1)', () => {
    walk.steps.forEach((s: Walk['steps'][number], i: number) => {
      const st: Record<string, number | string | boolean> = { time: 250, fdbk: 0, mix: 0.5, pingpong: 0, repeatdamping: 6000, playing: false, source: 'click' };
      const r = F.createWalkRunner(walk, st, F.walkItems(walk).findIndex((it: { kind: string; step?: { id: string } }) => it.kind === 'step' && it.step?.id === s.id));
      r.next();
      assert.equal(r.view().kind === 'listen', !!s.needsSound, s.id);
    });
    assert.equal(walk.steps.filter((s: { needsSound?: true }) => s.needsSound).length, 1);
  });
});

describe('2. budgets and wording', () => {
  it('DO ≤ 160, NOTICE ≤ 200, WHY ≤ 240 — every lab’s steps; Tour line ≤ 120', () => {
    for (const [lab, l] of Object.entries(LAB_LESSONS) as [string, { steps?: { do: string; notice: string; why: string }[] }][]) {
      for (const s of l.steps ?? []) {
        assert.ok(s.do.length <= T.WALK_BUDGET.do, `${lab} DO ${s.do.length}`);
        assert.ok(s.notice.length <= T.WALK_BUDGET.notice, `${lab} NOTICE ${s.notice.length}`);
        assert.ok(s.why.length <= T.WALK_BUDGET.why, `${lab} WHY ${s.why.length}`);
      }
    }
    for (const c of DELAY_WALK.tour) assert.ok(c.line.length <= T.WALK_BUDGET.tourLine, `${c.id} ${c.line.length}`);
    assert.ok(DELAY_WALK.freePlay.length <= T.WALK_BUDGET.tourLine);
  });
  it('no "N of total" anywhere the walk writes', () => {
    const host = read('src/features/lab/walkthrough/WalkthroughHost.tsx');
    const menu = read('src/features/lab/walkthrough/GuideMeKey.tsx');
    for (const src of [host, menu, ...DELAY_WALK.tour.map((c: { line: string }) => c.line)]) {
      assert.doesNotMatch(src, /\$\{[^}]+\}\s*(of|\/)\s*\$\{/);
      assert.doesNotMatch(src, /\b\d+\s+of\s+\d+\b/);
    }
  });
  it('glass boxes sit inside the display (0–1)', () => {
    for (const [k, b] of Object.entries(DELAY_WALK.glass ?? {}) as [string, { x: number; y: number; w: number; h: number }][]) {
      assert.ok(b.x >= 0 && b.y >= 0 && b.w > 0 && b.h > 0 && b.x + b.w <= 1.0001 && b.y + b.h <= 1.0001, k);
    }
  });
  it('the idle wait is 20 s (H9) and "close enough" is ±4 % (H4)', () => {
    assert.equal(T.WALK_IDLE_MS, 20_000);
    assert.equal(T.WALK_NEAR_PCT, 4);
  });
});

describe('3. H7 — everything on the page is introduced', () => {
  const walk = DELAY_WALK;
  /** The on-screen word for an anchor, which the card's words must contain. */
  const word = (a: string) => {
    if (a === 'display') return /display/i;
    if (a === 'play') return /play button/;
    const name = a.slice(a.indexOf(':') + 1);
    const label = { time: 'TIME', fdbk: 'FDBK', mix: 'MIX', color: 'COLOR', src: 'SOURCE', pingpong: 'PING-PONG', repeatdamping: 'REPEAT DAMPING' }[name];
    return new RegExp((label ?? name).replace(/[-]/g, '\\-'));
  };
  it('every dock key, every readout and the display is on the page’s introduces list', () => {
    const need = ['display', 'play', 'lane:time', ...BEZEL.map((b) => `bezel:${b}`), 'key:src', ...GROUPS.map((g) => `key:${g.id}`)];
    for (const p of PARAMS) if (!GROUPS.some((g) => g.members.includes(`P.${p.id}`))) need.push(`key:${p.name}`);
    for (const n of need) assert.ok(walk.introduces.includes(n as never), `${n} is not introduced`);
  });
  it('each introduced item gets its own callout: a Tour card or a step that NAMES it', () => {
    for (const a of walk.introduces) {
      const byTour = walk.tour.some((c) => (c.introduces ?? []).includes(a) && word(a).test(c.line));
      const byStep = walk.steps.some((s) => asList(s.anchor).includes(a) && word(a).test(s.do));
      assert.ok(byTour || byStep, `${a}: no card names it`);
    }
  });
  /** A control as the student sees it: a fader key and its own lane are ONE
   *  (owner 2026-11-29: "I have to do the TIME stage twice"). */
  const controlOf = (a: string) => (a === 'play' ? 'play' : a.replace(/^(key|lane|chip):/, ''));
  it('each dock control (and the header ▶) has its OWN Tour card, in dock order — never one card for the whole dock (owner 2026-11-29)', () => {
    const order = ['time', 'fdbk', 'mix', 'color', 'src', 'play'];
    const cards = walk.tour.filter((c) => (c.introduces ?? []).some((a) => /^(key:|lane:|play$)/.test(a)));
    assert.deepEqual(cards.map((c) => controlOf((c.introduces ?? [])[0])), order);
    for (const c of walk.tour) {
      assert.ok(!asList(c.anchor).includes('dock'), `${c.id}: one card for the whole dock`);
      const controls = [...new Set((c.introduces ?? []).filter((a) => /^(key:|lane:|chip:|play$)/.test(a)).map(controlOf))];
      assert.ok(controls.length <= 1, `${c.id} introduces ${controls.length} controls`);
      for (const a of (c.introduces ?? []).filter((x) => /^(key:|lane:|chip:|play$)/.test(x))) assert.ok(word(a).test(c.line), `${c.id}: its line does not name ${a}`);
    }
  });
  it('RATCHET: a fader key and its own lane are ONE control with exactly ONE card introducing both; no two cards share a primary control; no two cards in a row ask for the same action', () => {
    const time = walk.tour.filter((c) => (c.introduces ?? []).some((a) => controlOf(a) === 'time'));
    assert.equal(time.length, 1, 'one TIME card');
    assert.deepEqual([...(time[0].introduces ?? [])].sort(), ['key:time', 'lane:time']);
    assert.deepEqual(time[0].tapTargets, ['lane:time'], 'it pulses the slider');
    assert.doesNotMatch(time[0].line, /Tap TIME/, 'TIME is already on the slider');
    const primaries = walk.tour.map((c) => (c.introduces ?? []).find((a) => /^(key:|lane:|play$)/.test(a))).filter(Boolean).map((a) => controlOf(a!));
    assert.equal(new Set(primaries).size, primaries.length, `a control with two cards: ${primaries.join(', ')}`);
    const action = (c: (typeof walk.tour)[number]) => [...new Set((c.tapTargets ?? []).map(controlOf))].sort().join('|');
    for (let i = 1; i < walk.tour.length; i++) {
      const a = action(walk.tour[i - 1]);
      if (a) assert.notEqual(action(walk.tour[i]), a, `${walk.tour[i - 1].id} → ${walk.tour[i].id} ask for the same thing`);
    }
  });
});

describe('7. control → display connection (owner 2026-11-29)', () => {
  const walk = DELAY_WALK;
  const isControl = (a: string) => /^(key:|lane:|chip:)/.test(a) || a === 'play';
  const isWatch = (a: string) => /^(glass:|bezel:)/.test(a) || a === 'display' || a === 'readouts';
  it('every card or step that points at a control also lights a readout or the part of the display that changes (a well spot alone never counts)', () => {
    for (const c of walk.tour) {
      const a = asList(c.anchor);
      if (a.some(isControl)) assert.ok(a.some(isWatch), `tour ${c.id}`);
    }
    for (const s of walk.steps) {
      const a = asList(s.anchor);
      if (a.some(isControl)) assert.ok(a.some((x) => /^glass:/.test(x) || x === 'display'), `${s.id}: no part of the display`);
    }
  });
  it('each control card lights its own readout where it has one (TIME, FDBK, MIX)', () => {
    for (const [id, cell] of [['time', 'bezel:time'], ['fdbk', 'bezel:fdbk'], ['mix', 'bezel:mix']]) {
      const c = walk.tour.find((x) => x.id === id)!;
      assert.ok(asList(c.anchor).includes(cell as never), `${id} → ${cell}`);
    }
    assert.ok(asList(walk.tour.find((x) => x.id === 'src')!.anchor).includes('glass:in'), 'SOURCE → IN');
    assert.ok(asList(walk.tour.find((x) => x.id === 'color')!.anchor).includes('glass:out'), 'COLOR → OUT (L / R lanes)');
  });
  it('every NOTICE points at something on screen: the display, a readout or a key — never only LAB NOTES', () => {
    for (const s of walk.steps) {
      const n = asList(s.noticeAnchor ?? s.anchor);
      assert.ok(n.some((x) => isWatch(x) || /^key:/.test(x)), `${s.id}: ${n.join(', ')}`);
    }
  });
  it('the display stays unfolded while a walk card is up (the walk never folds it; the rack holds its fold)', () => {
    const rack = code('src/screens/lab/rack/RackUnit.tsx');
    assert.match(rack, /const walkUp = useWalkUp\(\);/);
    assert.match(rack, /if \(peek && walkUp\) setPeek\(false\);/);
    assert.match(rack, /shouldTrayFold\([^;]*\) &&\s*!walkUp;/);
    assert.match(rack, /allowed: peekAllowed && !walkUp && /);
    const host = code('src/features/lab/walkthrough/WalkthroughHost.tsx');
    assert.match(host, /setWalkUp\(running\);/);
  });
});

describe('8. the walk never moves the student’s view (owner 2026-11-29: "it changes just because the slider went to an extreme")', () => {
  const DIR = 'src/features/lab/walkthrough';
  for (const f of readdirSync(join(ROOT, DIR))) {
    it(`${f}: no scrolling, no LAB NOTES opening, no fold / collapse / tab switch`, () => {
      const s = code(`${DIR}/${f}`);
      assert.doesNotMatch(s, /scrollTo\b|scrollWellTo|scrollWellBy|requestLabNotesOpen|setPeek|toggleStage|setStageCollapsed|scrollToEnd/);
    });
  }
  it('the scroll and LAB NOTES plumbing is gone from the frame', () => {
    assert.doesNotMatch(code('src/features/lab/screenGuide/guideRegions.ts'), /useWellScroller|scrollWellBy/);
    assert.doesNotMatch(code('src/screens/lab/rack/RackUnit.tsx'), /useWellScroller|wellYRef/);
    assert.doesNotMatch(code('src/screens/lab/LabShell.tsx'), /SectionOpenRequest|useLabNotesOpenSignal/);
  });
});

describe('9. step 4 and every step that names a control: the control or its readout is lit (owner 2026-11-29)', () => {
  const NAMES: [RegExp, string[]][] = [
    [/\bTIME\b/, ['lane:time', 'key:time', 'bezel:time']],
    [/\bFDBK\b/, ['key:fdbk', 'bezel:fdbk']],
    [/\bMIX\b/, ['key:mix', 'bezel:mix']],
    [/\bCOLOR\b/, ['key:color']],
    [/\bSOURCE\b/, ['key:src']],
    [/play button/, ['play']],
  ];
  it('a step that names a control lights it or its readout', () => {
    for (const s of DELAY_WALK.steps) {
      const a = asList(s.anchor);
      for (const [re, spots] of NAMES) if (re.test(s.do)) assert.ok(spots.some((x) => a.includes(x as never)), `${s.id} names ${re} but lights none of ${spots.join(', ')}`);
    }
  });
  it('never asks to "keep" a value: a value an earlier step set is said to be there, its readout lit, with a hint while it is not', () => {
    const s4 = DELAY_WALK.steps[3];
    assert.doesNotMatch(s4.do, /^Keep\b/);
    assert.match(s4.do, /already at 500 ms/);
    assert.equal(s4.keep?.length, 2);
    for (const a of ['bezel:time', 'bezel:mix']) assert.ok(asList(s4.anchor).includes(a as never), a);
    for (const s of DELAY_WALK.steps) assert.doesNotMatch(s.do, /^Keep\b/, s.id);
  });
  it('a tray covering a needed control: the card says to close it, never closes it', () => {
    const host = code('src/features/lab/walkthrough/WalkthroughHost.tsx');
    assert.match(host, /trayCovers: \(label: string\) => `Close the \$\{label\} tray \(its ✕\) to reach this step’s control\.`/);
    assert.doesNotMatch(host, /closeTray|setOpenTrayId/);
  });
});

describe('10. one first-visit surface (owner 2026-11-29: "fix the popup pile-up")', () => {
  const shell = code('src/screens/lab/LabShell.tsx');
  const host = code('src/features/lab/walkthrough/WalkthroughHost.tsx');
  it('on LEARN the walk’s opening card takes the intro card’s slot (H8: the walk itself only on EXPLORE)', () => {
    assert.match(shell, /const walkOpenerOn = !!walk && !!rack && mode === 'learn';/);
    assert.match(shell, /const walkOn = !!walk && !!rack && mode === 'explore';/);
    assert.match(host, /useScreenGuideTakeover\(`walk:\$\{walk\.id\}:learn`, seen, handlers\);/);
    assert.match(host, /primaryLabel=\{WALK_TEXT\.startOnExplore\}/);
    assert.match(host, /startOnExplore: 'START ›',/);
  });
  it('START ON EXPLORE › hands the walk over: it carries on at its next card from the first frame, no gate and no wait', () => {
    assert.match(host, /setWalkHandoff\(\{ walkId: walk\.id, session: session \?\? '', at: nextAt \}\);/);
    assert.match(host, /const \[handoffAt\] = useState\(\(\) => takeWalkHandoff\(walk\.id, session\)\);/);
    assert.match(host, /const \[running, setRunning\] = useState\(handoffAt != null\);/);
    assert.match(host, /if \(runnerRef\.current\) return;/, 'never a second start');
  });
  it('while the opening card or the walk is up, the arrival Sound Safety ask never opens over it (dropped, not declined: the first ▶ asks)', () => {
    const opener = host.slice(host.indexOf('export function WalkOpener('));
    assert.match(opener, /setIntroCardOwed\(signalId, up\);/);
    assert.match(host, /setIntroCardOwed\(signalId, running\);/);
    const ack = code('src/features/audio/soundSafetyAck.ts');
    assert.match(ack, /if \(i\.kind === 'auto' && \(i\.workUnderway \|\| i\.cardOwed\)\) return 'drop';/);
    assert.doesNotMatch(host, /markSoundAsk|requestAudioOutput|SoundSafety/, 'the walk never asks for sound, nor dismisses the sheet');
  });
  it('the takeover’s auto-start has no wait of its own (presents with the page)', () => {
    assert.match(code('src/features/lab/screenGuide/ScreenGuide.tsx'), /export const SCREEN_INTRO_SETTLE_MS = 0;/);
  });
});

describe('11. intro wording (owner 2026-11-29)', () => {
  it('on a walk page the intro line names GUIDE ME (the big button and the ⓘ), not "Tap ⓘ … explained step by step"', async () => {
    const T2 = await import('../src/features/lab/screenGuide/types.ts');
    assert.match(T2.SCREEN_INTRO_WALK_NOTE, /GUIDE ME STEP BY STEP/);
    assert.match(T2.SCREEN_INTRO_WALK_NOTE, /ⓘ/);
    const host = code('src/features/lab/walkthrough/WalkthroughHost.tsx');
    assert.match(host, /<Text style=\{styles\.note\}>\{SCREEN_INTRO_WALK_NOTE\}<\/Text>/);
    assert.match(code('src/features/lab/screenGuide/ScreenGuide.tsx'), /note=\{takeover \? SCREEN_INTRO_WALK_NOTE : undefined\}/);
  });
  it('Delay’s WHERE TO START agrees with the steps: no FDBK 75% before step 2’s 0%, and it names GUIDE ME', () => {
    const start = DELAY_WALK.intro!.start;
    assert.doesNotMatch(start, /75%/);
    assert.match(start, /GUIDE ME/);
    assert.match(start, /SOURCE on CLICK 120 and ▶/);
  });
});

describe('4. H10 — Show me', () => {
  const screen = code('src/screens/lab/FxLabScreen.tsx');
  it('the page hands over a setter for every control and the source, and none for ▶', () => {
    assert.match(screen, /for \(const p of config\.params\) \{\s*out\[fxWalkName\(p\)\] = \{ set: \(v\) => typeof v === 'number' && setParamRef\.current\(p\.paramId, v\), slider: !!p\.fader, \.\.\.\(p\.fader \? \{ pos: \(v: number\) => faderPos\(p\.fader!, v\) \} : null\) \};/);
    assert.match(screen, /out\.source = \{/);
    assert.doesNotMatch(screen, /out\.playing\s*=/);
  });
  it('every rule Show me can do has a setter; step 1 (▶) never shows it', () => {
    const setters = Object.fromEntries([...PARAMS.map((p) => p.name), 'source'].map((n) => [n, { set: () => {} }]));
    const showable = DELAY_WALK.steps.filter((s) => s.done && E.ruleShowable(s.done, setters)).map((s) => s.id);
    assert.deepEqual(showable, ['delay.slapback', 'delay.quarter', 'delay.feedback', 'delay.pingpong', 'delay.damping']);
    for (const id of showable) {
      const s = DELAY_WALK.steps.find((x) => x.id === id)!;
      for (const p of E.ruleParams(s.done as Rule)) assert.ok(setters[p], `${id}: ${p} has no setter`);
    }
  });
  it('Show me goes through the page’s own setter and never touches credit', () => {
    const host = code('src/features/lab/walkthrough/WalkthroughHost.tsx');
    assert.match(host, /const setter = setters\[mv\.param\];/);
    assert.doesNotMatch(host, /markLabUnit|registerLabUnits|reportTrainingComplete|labCompletion/);
  });
});

describe('5. house rules in the source', () => {
  const DIR = 'src/features/lab/walkthrough';
  const files = readdirSync(join(ROOT, DIR)).map((f) => `${DIR}/${f}`);
  const all = files.map((f) => ({ f, s: code(f) }));
  const host = code(`${DIR}/WalkthroughHost.tsx`);
  const menu = code(`${DIR}/GuideMeKey.tsx`);
  it('the store is createLocalStore under ape:intro:*; nothing in walkthrough/ touches AsyncStorage', () => {
    const store = code(`${DIR}/walkthroughStore.ts`);
    assert.match(store, /const store = createLocalStore<Saved>\(\{\s*key: WALKTHROUGH_STORE_KEY,/);
    assert.match(store, /export const WALKTHROUGH_STORE_KEY = 'ape:intro:walkthroughs';/);
    assert.match(store, /onScreenIntrosReset\(\(\) => store\.reset\(\)\)/);
    for (const { f, s } of all) assert.doesNotMatch(s, /AsyncStorage/, f);
    assert.match(code('src/features/account/clearLocalAccountData.ts'), /k\.startsWith\('ape:intro:'\)/, 'the intro family survives both wipes');
  });
  it('a failed read auto-starts nothing: UNREADABLE is never "owed"', () => {
    assert.match(host, /entry === 'loading' \? 'loading' : entry === 'unreadable' \? 'unreadable' : bypass \? false : autoAt == null/);
  });
  it('the dim never takes a touch; only the card does; no native Modal; no Modal-on-Modal', () => {
    assert.match(host, /<View key=\{i\} pointerEvents="none" style=\{\[styles\.pane,/);
    assert.match(host, /pointerEvents="none"\s*style=\{\[styles\.spot,/);
    assert.match(host, /<View ref=\{rootRef\} collapsable=\{false\} style=\{styles\.overlay\} pointerEvents="box-none"/);
    for (const s of [host, menu]) {
      assert.doesNotMatch(s, /\bModal\b/);
      assert.doesNotMatch(s, /DimModal/);
    }
  });
  it('no InteractionManager, no raw Alert, deferred work through runSoon', () => {
    for (const { f, s } of all) {
      assert.doesNotMatch(s, /InteractionManager/, f);
      assert.doesNotMatch(s, /\bAlert\b/, f);
    }
    assert.match(host, /runSoon\(\(\) => void measure\(\)\)/);
  });
  it('the pulse rides useDecorativeMotion; Low-Light draws outlines, not more black', () => {
    assert.match(host, /const motion = useDecorativeMotion\(\);/);
    // ONE pulse: the house attention pulse on the tap target (section 13);
    // the lit spots hold a steady outline.
    assert.match(host, /const pulse = usePulseStyle\(true\);/);
    assert.doesNotMatch(host, /Animated\.loop\(|withRepeat\(|new Animated\.Value/);
    assert.match(host, /const panes = L && dimmed && !lowLight \? dimPanes\(holes, L\.W, L\.H\) : \[\];/);
  });
  it('dim is not lock: walkDim is a look only, the key still fires; the walkthrough never sets `locked`', () => {
    const btn = code('src/screens/lab/rack/DockButton.tsx');
    assert.match(btn, /walkDim && !dim && styles\.walkDim,/);
    assert.match(btn, /onPress=\{handlePress\}/);
    assert.doesNotMatch(btn, /disabled=\{[^}]*walkDim/);
    const rack = code('src/screens/lab/rack/RackUnit.tsx');
    assert.equal((rack.match(/walkDim=\{walkDims\(walkFocus, p\.anchor \?\? p\.id\)\}/g) ?? []).length, 8, 'every dock key, never in place of `dim`');
    for (const { f, s } of all) assert.doesNotMatch(s, /\blocked\s*:/, f);
  });
  it('auto-start goes through the Screen Guide host’s gates (Low-Light / kill switch, focus, popups, hold, work under way)', () => {
    const sg = code('src/features/lab/screenGuide/ScreenGuide.tsx');
    assert.match(sg, /const seen = seenOverride !== undefined \? seenOverride : bypass \? false : stored;/);
    assert.match(sg, /const clear = seen === false && focused && !suppressed && !previewActive && !labTermFirst && !hold && \(inModal \|\| !modalUp\);/);
    assert.match(sg, /seenOverride=\{takeover\?\.seen\}/);
    assert.match(host, /useScreenGuideTakeover\(`walk:\$\{walk\.id\}`, seen, handlers\);/);
  });
  it('one popup per visit (H3): with a walk the intro card does not also show; the walk carries the lab term', () => {
    const sg = code('src/features/lab/screenGuide/ScreenGuide.tsx');
    assert.match(sg, /if \(takeover\) \{\s*claimIntro\(offer\.id\);\s*takeover\.handlers\.current\.present\(term\);\s*return;\s*\}/);
    assert.match(host, /setLabTermCarrier\(carrierId, term \? 'ready' : 'none'\)/);
    assert.match(host, /setIntroCardOwed\(signalId, running\);/);
  });
  it('the header ⓘ opens Guide me (H2), whose EXPLAIN THIS SCREEN is today’s stepped guide', () => {
    const sg = code('src/features/lab/screenGuide/ScreenGuide.tsx');
    assert.match(sg, /if \(t\) \{\s*void markScreenGuideHintSeen\(\);\s*t\.handlers\.current\.onKey\(\(\) => setShown\(\{ title, guide, mode: 'guide' \}\)\);/);
    assert.match(menu, /fromStart: '▶ GUIDE ME FROM THE START'/);
    assert.match(menu, /explain: 'ⓘ EXPLAIN THIS SCREEN'/);
    assert.match(menu, /button: '▶ GUIDE ME STEP BY STEP'/);
  });
  it('EXPLORE only (H8), mounted inside the Screen Guide host; the big button sits first in the well', () => {
    const shell = code('src/screens/lab/LabShell.tsx');
    assert.match(shell, /const walkOn = !!walk && !!rack && mode === 'explore';/);
    assert.match(shell, /\{walkOn && walk \? <WalkthroughHost binding=\{walk\} session=\{walkSession\} noticeBeside \/> : null\}/);
    assert.match(shell, /\{walk \? <GuideMeButton walkId=\{walk\.walk\.id\} \/> : null\}/);
  });
  it('never blocks leaving: BACK closes the walk first, the header stays live (the dim takes no touch)', () => {
    assert.match(host, /useBackWhileFocused\(running && !menu, \(\) => \{\s*(?:\/\/[^\n]*\n\s*)*if \(trayOpen\) \{\s*requestRackTrayClose\(trayOpen\);\s*return true;\s*\}\s*end\('skipped'\);\s*return true;/);
    assert.match(menu, /useBackWhileFocused\(true, \(\) => \{\s*onClose\(\);\s*return true;/);
  });
});

describe('6. shared-shell wording (D41)', () => {
  it('the header ⓘ on a walk page opens Guide me, so no guide on such a page says the ⓘ "explains" directly', () => {
    const delay = read('src/screens/lab/delayScreenGuides.ts');
    assert.doesNotMatch(delay, /Tap ⓘ (at the top|in the header|beside)/);
  });
  it('the guides that name the header ⓘ are listed (shrink-only): wave 1+ revisits each when its walk lands', () => {
    const found: string[] = [];
    const walk = (dir: string) => {
      for (const e of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
        const p = `${dir}/${e.name}`;
        if (e.isDirectory()) walk(p);
        else if (/ScreenGuides\.ts$/.test(e.name) && /Tap ⓘ/.test(read(p))) found.push(p);
      }
    };
    walk('src/screens/lab');
    const LISTED = [
      'src/screens/lab/cableinstall/cableInstallScreenGuides.ts',
      'src/screens/lab/calc/calcScreenGuides.ts',
      'src/screens/lab/eartraining/earTrainingScreenGuides.ts',
      'src/screens/lab/eq/eqScreenGuides.ts',
      'src/screens/lab/meter/meterScreenGuides.ts',
      'src/screens/lab/micspeaker/micSpeakerScreenGuides.ts',
      'src/screens/lab/patchbay/patchbayScreenGuides.ts',
      'src/screens/lab/roomdesign/roomdesignScreenGuides.ts',
      'src/screens/lab/speech/speechScreenGuides.ts',
      'src/screens/lab/tube/tubeScreenGuides.ts',
      'src/screens/lab/tuning/tuningScreenGuides.ts',
      'src/screens/lab/wave/waveScreenGuides.ts',
    ];
    for (const f of found) assert.ok(LISTED.includes(f), `${f} names the ⓘ: check its wording against Guide me, then list it`);
  });
  it('the old intro-card line still reads as before where no walk takes the slot', () => {
    const t = read('src/features/lab/screenGuide/types.ts');
    assert.match(t, /export const SCREEN_INTRO_GUIDE_NOTE = 'Tap ⓘ at the top of the screen to have it explained step by step\.';/);
    assert.doesNotMatch(code('src/features/lab/walkthrough/WalkthroughHost.tsx'), /SCREEN_INTRO_GUIDE_NOTE/, 'Tour card 1 does not carry it: the ⓘ now opens Guide me');
  });
});

describe('12. touch lights (owner 2026-11-29: "I was moving TIME, but did not see any display change and the display was dimmed")', async () => {
  const TO = await import('../src/features/lab/walkthrough/touch.ts');
  const walk = DELAY_WALK;
  const CONTROLS = ['lane:time', 'key:time', 'key:fdbk', 'key:mix', 'key:color', 'key:src', 'play'];
  it('every dock control (and ▶) has watch spots registered: its readout and / or the part of the display it changes', () => {
    for (const c of CONTROLS) {
      const w = TO.watchSpots(walk, c);
      assert.ok(w.some((a: string) => /^(glass:|bezel:)/.test(a)), `${c}: no watch spot`);
    }
  });
  it('a touch on a dimmed control lights it with its watch spots, whatever card is up (pure resolver)', () => {
    const readouts = walk.tour.find((c) => c.id === 'readouts')!;
    const own = asList(readouts.anchor);
    assert.ok(!own.includes('glass:out' as never), 'THE READOUTS card alone leaves the display dimmed');
    const lit = new Set([...own, ...TO.touchSpots(walk, 'lane:time')]);
    for (const a of ['lane:time', 'key:time', 'bezel:time', 'glass:out']) assert.ok(lit.has(a as never), a);
    assert.deepEqual(TO.touchSpots(walk, 'fdbk').sort(), ['bezel:fdbk', 'glass:out', 'key:fdbk']);
  });
  it('a change made in a tray lights the key that holds it (PING-PONG → COLOR → OUT); ▶ → its own spots', () => {
    assert.equal(TO.paramControl(walk, 'pingpong'), 'color');
    assert.equal(TO.paramControl(walk, 'repeatdamping'), 'color');
    assert.equal(TO.paramControl(walk, 'time'), 'time');
    assert.ok(TO.touchSpots(walk, TO.paramControl(walk, 'pingpong')).includes('glass:out'));
    assert.ok(TO.touchSpots(walk, TO.paramControl(walk, 'playing')).includes('play'));
    assert.equal(TO.TOUCH_HOLD_MS, 2000);
  });
  it('wired: every key, the lane, its − / + and every value change report the touch; the card is placed without them (never moves)', () => {
    assert.match(code('src/screens/lab/rack/DockButton.tsx'), /noteWalkUse\(anchorId\);/);
    const rack = code('src/screens/lab/rack/RackUnit.tsx');
    assert.match(rack, /reportRackDrag\(on\);\s*if \(on\) noteWalkUse\(`lane:\$\{boundAnchor \?\? ''\}`\);/);
    assert.match(rack, /noteWalkUse\(`lane:\$\{param\.anchor \?\? param\.id\}`\);/);
    const host = code('src/features/lab/walkthrough/WalkthroughHost.tsx');
    assert.match(host, /if \(name\) \{\s*lightTouch\(\[name\]\);/);
    assert.match(host, /const names = changed\.map\(\(k\) => paramControl\(walk, k\)\);\s*lightTouch\(names\);/);
    assert.match(host, /const placeLit = L \? L\.lit\.filter\(\(l\) => !l\.touch\) : \[\];/);
    assert.doesNotMatch(host.slice(host.indexOf('const placeLit')), /L\.lit\.filter\(\(l\) => l\.hard\)/, 'placement never reads touch spots');
  });
  it('a value a step needs kept lights its control while its hint shows (step 4: TIME slider + readout)', () => {
    const host = code('src/features/lab/walkthrough/WalkthroughHost.tsx');
    assert.match(host, /const keep = keepKey \? keepKey\.split\('\|'\)\.flatMap\(\(n\) => touchSpots\(walk, n\)\) : \[\];/);
  });
});

describe('13. tap targets pulse (owner 2026-11-29: "at every stage where it says tap the button make that button pulse")', async () => {
  const TT = await import('../src/features/lab/walkthrough/tapTargets.ts');
  const AD = await import('../src/features/lab/walkthrough/adapt.ts');
  const ST = await import('../src/features/lab/screenGuide/types.ts');
  const walk = DELAY_WALK;
  const step = (id: string) => walk.steps.find((s) => s.id === id)!;
  /** Every anchor a tap target may name: the page's anchors, the choices of
   *  each options tray (DockTray registers `chip:<anchor>`), the big GUIDE ME
   *  button and the header ⓘ — each checked against its registration. */
  function tapAnchors(): Set<string> {
    const s = validAnchors(walk);
    const tray = code('src/screens/lab/rack/DockTray.tsx');
    assert.match(tray, /useGuideRegion\(passThrough && param\?\.kind === 'options' \? `chip:\$\{param\.anchor \?\? param\.id\}` : null, choicesRef\);/);
    assert.match(tray, /<View ref=\{choicesRef\} collapsable=\{false\} style=\{styles\.grid\}>/);
    assert.match(code('src/screens/lab/rack/RackUnit.tsx'), /kind: 'options',\s*id: openParam\.id,\s*anchor: openParam\.anchor,/);
    for (const p of PARAMS) if (!GROUPS.some((g) => g.members.includes(`P.${p.id}`))) s.add(`chip:${p.name}`);
    s.add('chip:src');
    assert.match(code('src/features/lab/walkthrough/GuideMeKey.tsx'), /useGuideRegion\('guideMe', ref\);[\s\S]*<Pressable\s*ref=\{ref\}/);
    s.add('guideMe');
    assert.match(code('src/features/lab/screenGuide/ScreenGuide.tsx'), /useGuideRegion\('info', keyRef\);[\s\S]*<Pressable\s*ref=\{keyRef\}\s*style=\{styles\.chip\}/);
    s.add('info');
    return s;
  }
  /** Every text the student reads on a card, with its tap targets. */
  const texts = (): { id: string; text: string; taps: string[] }[] => [
    { id: 'intro', text: `${walk.walkIntro!.learn} ${walk.walkIntro!.next}`, taps: walk.introTapTargets ?? [] },
    ...walk.tour.map((c) => ({ id: `tour.${c.id}`, text: c.line, taps: c.tapTargets ?? [] })),
    ...walk.steps.map((s) => ({ id: s.id, text: s.do, taps: s.tapTargets ?? [] })),
    { id: 'free', text: `${walk.freePlay} ${ST.SCREEN_INTRO_WALK_NOTE}`, taps: walk.freeTapTargets ?? [] },
  ];

  it('RATCHET: every card or step whose words say tap / press / open / pick / switch / slide declares a tap target', () => {
    for (const t of texts()) if (TT.TAP_WORDS.test(t.text)) assert.ok(t.taps.length > 0, `${t.id}: "${t.text}" has no tapTargets`);
    // The words themselves: "Long-press one for its lesson" is an aside, not a step.
    assert.ok(TT.TAP_WORDS.test('Tap TIME') && TT.TAP_WORDS.test('then open COLOR') && TT.TAP_WORDS.test('switch REPEAT DAMPING') && TT.TAP_WORDS.test('slide TIME'));
    assert.ok(!TT.TAP_WORDS.test('Long-press one for its lesson.'));
  });
  it('RATCHET: every tap target is a real registered anchor', () => {
    const ok = tapAnchors();
    for (const t of texts()) for (const a of t.taps) assert.ok(ok.has(a), `${t.id}: ${a} is not a registered anchor`);
  });
  it('filled for every Delay card and step that names a control, in the order the words name them', () => {
    assert.equal(walk.introTapTargets, undefined, 'the calm opening card names no control');
    assert.deepEqual(walk.freeTapTargets, ['guideMe', 'info'], 'the end card: run it again from the big button or the ⓘ');
    for (const c of walk.tour.filter((c) => c.id !== 'display' && c.id !== 'readouts')) assert.deepEqual(c.tapTargets, (c.introduces ?? []).slice(0, 1), c.id);
    assert.deepEqual(step('delay.play').tapTargets, ['key:src', 'chip:src', 'play']);
    assert.deepEqual(step('delay.slapback').tapTargets, ['key:fdbk', 'chip:fdbk', 'lane:time']);
    assert.deepEqual(step('delay.quarter').tapTargets, ['key:fdbk', 'chip:fdbk', 'lane:time']);
    assert.deepEqual(step('delay.feedback').tapTargets, ['lane:time', 'key:mix', 'chip:mix', 'key:fdbk', 'chip:fdbk']);
    assert.deepEqual(step('delay.pingpong').tapTargets, ['lane:time', 'key:fdbk', 'chip:fdbk', 'key:mix', 'chip:mix', 'key:color', 'chip:pingpong']);
    assert.deepEqual(step('delay.damping').tapTargets, ['key:color', 'chip:repeatdamping']);
  });

  const BASE = { playing: false, source: 'click', time: 500, fdbk: 0.25, mix: 0.5, pingpong: 0, repeatdamping: 20000 };
  const ctxFor = (id: string, st: Record<string, unknown>, tray: string | null = null, blocked?: Record<string, string>) => {
    const s = step(id);
    return { walk, rule: s.done, keep: (s.keep ?? []).map((k) => k.rule), state: { ...BASE, ...st }, used: new Set<string>(), tray, blocked };
  };
  const all = () => true;
  const now = (id: string, st: Record<string, unknown>, tray: string | null = null, blocked?: Record<string, string>) =>
    TT.pulseTargets(step(id).tapTargets!, ctxFor(id, st, tray, blocked), all);

  it('a DO step: one at a time, in order; each stops when done, the next starts; one already set is skipped', () => {
    // Step 1: SOURCE, then its tray's choices, then ▶.
    assert.deepEqual(now('delay.play', { source: 'sine' }), ['key:src']);
    assert.deepEqual(now('delay.play', { source: 'sine' }, 'src'), ['chip:src'], 'its tray open: the pick inside it');
    assert.deepEqual(now('delay.play', { source: 'click' }), ['play']);
    assert.deepEqual(now('delay.play', { source: 'click' }, null, { playing: 'grayed' }), [], '▶ grayed: nothing pulses, the card says why');
    // Step 5, end to end: TIME → FDBK → its 75% → MIX → 100% WET → COLOR → PING-PONG.
    const id = 'delay.pingpong';
    assert.deepEqual(now(id, {}), ['lane:time']);
    assert.deepEqual(now(id, { time: 250 }), ['key:fdbk']);
    assert.deepEqual(now(id, { time: 250 }, 'fdbk'), ['chip:fdbk']);
    assert.deepEqual(now(id, { time: 250, fdbk: 0.75 }), ['key:mix']);
    assert.deepEqual(now(id, { time: 250, fdbk: 0.75 }, 'mix'), ['chip:mix']);
    assert.deepEqual(now(id, { time: 250, fdbk: 0.75, mix: 1 }), ['key:color'], '"open COLOR": the COLOR key');
    assert.deepEqual(now(id, { time: 250, fdbk: 0.75, mix: 1 }, 'color'), ['chip:pingpong'], '…then the PING-PONG choice inside the open tray');
    assert.deepEqual(now(id, { time: 250, fdbk: 0.75, mix: 1, pingpong: 1 }, 'color'), [], 'done ones stop');
    // Step 6: COLOR, then REPEAT DAMPING.
    assert.deepEqual(now('delay.damping', {}), ['key:color']);
    assert.deepEqual(now('delay.damping', {}, 'color'), ['chip:repeatdamping']);
  });
  it('a value the step needs kept pulses first while it is off (step 4: TIME back to the top, as its hint says)', () => {
    assert.deepEqual(now('delay.feedback', {}), ['key:fdbk'], 'TIME and MIX already right: straight to FDBK');
    assert.deepEqual(now('delay.feedback', { time: 300 }), ['lane:time']);
    assert.deepEqual(now('delay.feedback', { mix: 1 }), ['key:mix']);
    assert.deepEqual(now('delay.feedback', {}, 'fdbk'), ['chip:fdbk'], 'FDBK 25% then 75%: the choices pulse until both are done');
  });
  it('not on screen (a shut tray, the card over it): passed over, never hunted for — the walk opens and scrolls nothing', () => {
    const c = ctxFor('delay.pingpong', { time: 250 }, 'fdbk');
    assert.deepEqual(TT.pulseTargets(step('delay.pingpong').tapTargets!, c, (a: string) => a !== 'chip:fdbk'), ['key:mix']);
    assert.deepEqual(TT.pulseTargets(step('delay.pingpong').tapTargets!, c, () => false), []);
  });
  it('a card the student reads: a target stops once used; the rest take turns (motion) or hold together (motion off)', () => {
    const card = walk.tour.find((c) => c.id === 'time')!;
    const read = (used: string[]) => ({ walk, state: BASE, used: new Set(used), tray: null });
    assert.deepEqual(TT.pulseTargets(card.tapTargets!, read([]), all), ['lane:time'], 'TIME: its slider pulses');
    assert.deepEqual(TT.pulseTargets(card.tapTargets!, read([TT.usedName('time')]), all), []);
    assert.equal(TT.usedName('lane:time'), 'time');
    // The end card's GUIDE ME line: the big button, then the ⓘ, wherever they are.
    const intro = walk.freeTapTargets!;
    assert.deepEqual(TT.pulseTargets(intro, read([]), all, 0), ['guideMe']);
    assert.deepEqual(TT.pulseTargets(intro, read([]), all, 1), ['info']);
    assert.deepEqual(TT.pulseTargets(intro, read([]), all, 2), ['guideMe']);
    assert.deepEqual(TT.pulseTargets(intro, read([]), all, 0, true), ['guideMe', 'info'], 'reduced motion / Low-Light: steady outlines, nothing alternates');
    assert.deepEqual(TT.pulseTargets(intro, read([]), (a: string) => a === 'info', 0), ['info'], 'on LEARN the big button is not there: the ⓘ alone');
  });
  it('RATCHET: no pulse without useDecorativeMotion — the ring is the house attention pulse, and nothing in walkthrough/ loops on its own', () => {
    const ap = code('src/features/lab/attentionPulse.tsx');
    assert.match(ap, /const allowed = useDecorativeMotion\(\);/);
    assert.match(ap, /if \(!run \|\| !allowed\) \{\s*t\.value = 1;/, 'motion off: held bright and still');
    const host = code('src/features/lab/walkthrough/WalkthroughHost.tsx');
    assert.match(host, /import \{ ATTENTION_PULSE_MS, usePulseStyle \} from '\.\.\/attentionPulse';/);
    assert.match(host, /function TapPulse\(\{ rect, lowLight \}: \{ rect: Rect; lowLight: boolean \}\) \{\s*const pulse = usePulseStyle\(true\);\s*return \(\s*<Animated\.View\s*pointerEvents="none"/);
    assert.match(host, /import Animated from 'react-native-reanimated';/);
    for (const f of readdirSync(join(ROOT, 'src/features/lab/walkthrough'))) {
      const s = code(`src/features/lab/walkthrough/${f}`);
      assert.doesNotMatch(s, /Animated\.loop\(|withRepeat\(|Animated\.timing\(|withTiming\(/, `${f}: a pulse of its own`);
    }
    // Turns only alternate with motion on; off, every open target holds steady.
    assert.match(host, /const turnsOn = motion && shown/);
    assert.match(host, /turn,\s*!motion,\s*\)/);
  });
  it('the pulse moves nothing: it is chosen after the card is placed, never part of its placement, and is lit through the dim', () => {
    const host = code('src/features/lab/walkthrough/WalkthroughHost.tsx');
    const kept = host.indexOf('const keepOut = L');
    const placed = host.indexOf('const slot: CardSlot | null =');
    const taps = host.indexOf('const tapNow = L');
    assert.ok(kept > 0 && placed > kept && taps > placed, 'the card is placed before the pulse is chosen');
    // Placement keeps off EVERY tap target on screen (a static set: section 14),
    // never off the one pulsing now — so the turns never move the card.
    assert.doesNotMatch(host.slice(kept, taps), /tapNow|turn\b/);
    // 2026-12-04: every measured tap target, less the next task's chips while a finished step's NOTICE is up and
    // the GUIDE ME button on the end card (the card may cover those; see walkthroughEngineGaps section 2026-12-04).
    assert.match(host.slice(kept, placed), /taps: L\.taps\.filter\(\(t\) => !\(noticeUp && !nextRowOpen && t\.key\.startsWith\('chip:'\)\) && !\(view\.kind === 'free' && t\.key === 'guideMe'\)\)\.map\(\(t\) => t\.rect\),/);
    assert.match(host, /const holes = L \? \[\.\.\.litShown\.map\(\(l\) => l\.rect\), \.\.\.tapNow\.map\(\(t\) => t\.rect\), \.\.\.namedNow\.map\(\(t\) => t\.rect\)\] : \[\];/);
    assert.match(host, /return !!t && !\(cardBox && overlaps\(t\.rect, cardBox\)\);/, 'never under the card');
  });
  it('the words agree with the pulse: "Tap TIME first…" only while TIME still needs moving', () => {
    // (2026-11-29: the rule moved, unchanged for a DO, into the pure tapTargets.ts
    // laneHintFor, which Tour cards about the slider now use too.)
    const host = code('src/features/lab/walkthrough/WalkthroughHost.tsx');
    assert.match(host, /const laneHint = laneHintFor\(walk, view, lane, state\);/);
    const tt = code('src/features/lab/walkthrough/tapTargets.ts');
    assert.match(tt, /tapTargetDone\(`lane:\$\{n\}`, \{ walk, rule: v\.step\.done,/);
    assert.match(tt, /if \(n === lane\) continue;/);
    // Step 5 with TIME already at 250 ms: TIME is done, so no hint and no pulse on it.
    assert.equal(TT.tapTargetDone('lane:time', ctxFor('delay.pingpong', { time: 250 })), true);
    assert.equal(TT.tapTargetDone('lane:time', ctxFor('delay.pingpong', { time: 400 })), false);
  });
  it('the Grounding & Electrical scene-page format carries tapTargets too (adapt.ts)', () => {
    const [s1, s2] = AD.fromScenePage(
      [
        { anchor: 'ge.08.scenario', do: 'Tap the outlet tester, then pick the reading.', notice: 'n', why: 'w', tapTargets: ['ge.08.tester', 'ge.08.reading'] },
        { anchor: 'ge.08.scenario', do: 'Read the card.', notice: 'n', why: 'w' },
      ],
      'ge.08',
    );
    assert.deepEqual(s1.tapTargets, ['ge.08.tester', 'ge.08.reading']);
    assert.equal(s2.tapTargets, undefined);
    assert.equal(TT.tapName('ge.08.tester'), 'ge.08.tester');
  });
});

describe('14. the card never covers what it points at (owner 2026-11-29: "time button options hidden behind the time callout")', async () => {
  const LY = await import('../src/features/lab/walkthrough/layout.ts');
  const SP = await import('../src/features/lab/walkthrough/spots.ts');
  const TT = await import('../src/features/lab/walkthrough/tapTargets.ts');
  const TO = await import('../src/features/lab/walkthrough/touch.ts');
  type R4 = [number, number, number, number];
  type Rect = { x: number; y: number; w: number; h: number };
  const R = ([x, y, w, h]: R4): Rect => ({ x, y, w, h });
  /**
   * The Delay EXPLORE page as measured in the preview (2026-11-29, my own tab,
   * measureGuideRegion on each registered spot, LEARN/EXPLORE header at the
   * top; the TIME slider bound). At 812 the stage is the same and the well is
   * 145 pt taller, so the lane, dock and keys sit 145 pt lower (checked
   * against the 812 screenshots 31–45). `trayFdbk`: the FDBK tray open.
   */
  const at = (dy: number): Record<string, R4> => ({
    tabs: [0, 59, 375, 41],
    display: [10, 110, 355, 160],
    readouts: [10, 270, 355, 44],
    well: [0, 391, 375, 151 + dy],
    stageToggle: [10, 357, 355, 34],
    play: [323, 12, 38, 38],
    info: [274, 17, 31, 27],
    guideMe: [12, 455, 351, 59],
    lane: [8, 550 + dy, 359, 48],
    dock: [0, 542 + dy, 375, 125],
    'key:time': [8, 605 + dy, 67, 53],
    'key:fdbk': [81, 605 + dy, 67, 53],
    'key:mix': [154, 605 + dy, 67, 53],
    'key:color': [227, 605 + dy, 67, 53],
    'key:src': [300, 605 + dy, 67, 53],
    'bezel:time': [11, 270, 106, 43],
    'bezel:fdbk': [117, 270, 107, 43],
    'bezel:mix': [223, 270, 107, 43],
    'well:designedResponse': [25, 772, 325, 293],
    'well:responseCaption': [25, 980, 325, 85],
  });
  const SIZES: { name: string; W: number; H: number; geo: Record<string, R4>; tray?: { key: string; tray: R4; chips: Record<string, R4> } }[] = [
    { name: '375x667', W: 375, H: 667, geo: at(0) },
    { name: '375x812', W: 375, H: 812, geo: at(145) },
    { name: '375x667, FDBK tray open', W: 375, H: 667, geo: at(0), tray: { key: 'fdbk', tray: [8, 440, 359, 96], chips: { 'chip:fdbk': [19, 481, 337, 44] } } },
  ];
  const walk = DELAY_WALK;
  const steps = walk.steps;
  /** Every card the walk shows, with a card height as tall as it draws on a phone. */
  /**
   * NOTHING TRUNCATED (owner 2026-11-29): the card's FIXED part — its head,
   * the instruction (Tour line / DO), the done line, the NOTICE's first
   * sentence, its buttons — as it draws at 375 wide (about 42 characters a
   * line in a 333 pt text column; 19 pt lines, 15 pt labels, 6 pt gaps).
   */
  const LINE = LY.CHARS_PER_LINE;
  const ln = (t: string) => Math.max(1, Math.ceil(t.length / LINE));
  const fixedOf = (v: Parameters<typeof SP.viewAnchors>[0]): number => {
    let h = 16 + 30;
    if (v.kind === 'intro') return h + 6 + 36 + 60;
    if (v.kind === 'tour') return h + 6 + ln(v.card.line) * 19 + 6 + 36;
    if (v.kind === 'do') {
      if (v.notice) h += 6 + ln(v.notice.step.doneLine ?? '') * 19 + 6 + 15 + ln(LY.firstSentence(v.notice.step.notice)[0]) * 18 + 6 + 25;
      h += 6 + ln(v.step.do) * 19;
    }
    return h;
  };
  const views: { id: string; view: Parameters<typeof SP.viewAnchors>[0]; cardH: number }[] = [
    { id: 'intro', view: { kind: 'intro', at: 0 }, cardH: 330 },
    ...walk.tour.map((card, i) => ({ id: `tour.${card.id}`, view: { kind: 'tour' as const, at: i + 1, card, first: i === 0 }, cardH: 150 })),
    ...steps.map((step, i) => ({ id: step.id, view: { kind: 'do' as const, at: 20 + i, step, n: i + 1 }, cardH: 130 })),
    ...steps.slice(1).map((step, i) => ({ id: `${step.id} (NOTICE of ${steps[i].id} rolled in)`, view: { kind: 'do' as const, at: 40 + i, step, n: i + 2, notice: { step: steps[i], n: i + 1, done: true } }, cardH: 260 })),
  ];

  function place(size: (typeof SIZES)[number], v: (typeof views)[number]) {
    const geo: Record<string, Rect | undefined> = Object.fromEntries(Object.entries(size.geo).map(([k, r]) => [k, R(r)]));
    if (size.tray) {
      geo.tray = R(size.tray.tray);
      for (const [k, r] of Object.entries(size.tray.chips)) geo[k] = R(r);
    }
    const trayOpen = size.tray?.key ?? null;
    const lane = 'time';
    const rectOf = (r: { region: string; box?: Rect }): Rect | null => {
      const m = geo[r.region];
      if (!m) return null;
      const g = r.box ? LY.glassRect(m, r.box) : m;
      if (r.region.startsWith('well:') || r.region === 'guideMe') return LY.clipRect({ x: g.x, y: Math.max(g.y, geo.well!.y), w: g.w, h: Math.min(g.y + g.h, geo.well!.y + geo.well!.h) - Math.max(g.y, geo.well!.y) }, size.W, size.H);
      return g;
    };
    const anchors = SP.viewAnchors(v.view);
    const resolved = anchors.map((a) => SP.resolveAnchor(a, lane, walk.glass)).filter((r): r is NonNullable<typeof r> => r != null);
    if (trayOpen && resolved.some((r) => r.keyName === trayOpen)) resolved.push({ key: 'tray', region: 'tray', hard: true });
    const lit = resolved.flatMap((r) => {
      const m = rectOf(r);
      return m ? [{ rect: LY.padRect(m), hard: r.hard, key: r.key }] : [];
    });
    const tapList = TT.viewTapTargets(walk, v.view);
    const taps = tapList.flatMap((a) => {
      const r = SP.resolveAnchor(a, lane, walk.glass);
      const m = r ? rectOf(r) : null;
      return m ? [{ key: a, rect: LY.padRect(m, LY.TAP_PAD) }] : [];
    });
    const names = new Set<string>([...resolved.filter((r) => r.keyName).map((r) => r.keyName!), ...tapList.map((a) => TO.controlName(a)).filter((n): n is string => n != null)]);
    const own = new Set(resolved.map((r) => r.key));
    const watch = [...new Set([...names].flatMap((n) => TO.watchSpots(walk, n)))]
      .filter((a) => !own.has(a))
      .flatMap((a) => {
        const r = SP.resolveAnchor(a, lane, walk.glass);
        const m = r ? rectOf(r) : null;
        return m ? [LY.padRect(m, LY.TAP_PAD)] : [];
      });
    const blocks = [geo.dock!, geo.lane!].map((r) => LY.padRect(r));
    const readOnly = v.view.kind === 'intro' || !lit.length;
    const rolling = v.view.kind === 'do' && v.view.notice != null;
    const noticeKeys = new Set<string>(rolling && v.view.kind === 'do' && v.view.notice ? asList(v.view.notice.step.noticeAnchor ?? v.view.notice.step.anchor) : []);
    const avoid = trayOpen && !lit.some((l) => l.key === 'tray') ? LY.padRect(geo.tray!) : null;
    const k = LY.cardKeepOut({ lit: readOnly ? [] : lit, taps: taps.map((t) => t.rect), blocks, watch: readOnly ? [] : watch, avoid, rolling, noticeKeys });
    const minH = fixedOf(v.view);
    const cardH = Math.max(v.cardH, minH);
    const base = { W: size.W, H: size.H, topLimit: geo.tabs!.y + geo.tabs!.h, bottomLimit: size.H, hard: k.hard, may: k.may, primary: readOnly ? null : (lit[0]?.rect ?? null), cardH, minH };
    const slot = LY.placeCard({ ...base, soft: k.soft, readouts: k.readouts });
    // The room there is with nothing named covered, and with only the readouts given up:
    // a readout may be covered only when the words do not fit beside it, and a
    // part of the display only when they do not fit beside the display either.
    const roomClear = LY.placeCard({ ...base, hard: [...k.hard, ...k.soft, ...k.readouts], soft: [], readouts: [], may: [] }).maxHeight;
    const roomOverReadouts = LY.placeCard({ ...base, hard: [...k.hard, ...k.soft], soft: [], readouts: [], may: [] }).maxHeight;
    const readoutsNeeded = roomClear < minH;
    const displayNeeded = roomOverReadouts < minH;
    const h = Math.min(cardH, slot.maxHeight);
    const card: Rect = { x: 0, y: slot.top != null ? slot.top : size.H - (slot.bottom ?? 0) - h, w: size.W, h };
    return { card, slot, lit, taps, blocks, minH, readoutsNeeded, displayNeeded };
  }

  it('the TIME card at 375x812 (the owner’s finding) sits clear of the slider lane, − / + included', () => {
    const v = views.find((x) => x.id === 'tour.time')!;
    const { card, blocks } = place(SIZES[1], v);
    for (const b of blocks) assert.ok(!LY.overlaps(card, b), `card ${JSON.stringify(card)} over ${JSON.stringify(b)}`);
    assert.ok(card.y + card.h <= SIZES[1].geo.lane[1], 'it sits above the lane');
  });
  for (const size of SIZES) {
    it(`RATCHET ${size.name}: every card and step clears the lane + dock block, every tap target and every focus spot`, () => {
      const bad: string[] = [];
      for (const v of views) {
        const { card, slot, lit, taps, blocks, readoutsNeeded, displayNeeded } = place(size, v);
        if (slot.maxHeight < 100) bad.push(`${v.id}: only ${slot.maxHeight} pt of room`);
        for (const b of blocks) if (LY.overlaps(card, b)) bad.push(`${v.id}: over the lane / dock`);
        for (const t of taps) if (LY.overlaps(card, t.rect)) bad.push(`${v.id}: over tap target ${t.key}`);
        for (const l of lit) {
          if (l.key.startsWith('well:') || !LY.overlaps(card, l.rect)) continue;
          // A readout cell only when the instruction could not fit beside it.
          if ((l.key === 'readouts' || l.key.startsWith('bezel:')) && readoutsNeeded) continue;
          // A part of the display only with the card's own tray open on a small
          // phone, when the words fit nowhere else (never with no tray).
          if (size.tray && displayNeeded && !l.hard) continue;
          bad.push(`${v.id}: over focus spot ${l.key}`);
        }
      }
      assert.deepEqual(bad, []);
    });
  }
  it('RATCHET (nothing truncated, owner 2026-11-29): at 375x667 every card and step gets room for its whole instruction and its NOTICE’s first sentence', () => {
    for (const size of SIZES.filter((x) => x.name === '375x667')) {
      const bad: string[] = [];
      for (const v of views) {
        const { slot, minH } = place(size, v);
        if (slot.maxHeight < minH) bad.push(`${v.id}: ${slot.maxHeight} pt for ${minH} pt of words`);
      }
      assert.deepEqual(bad, []);
    }
    // The card itself: no line limit on any instruction, the DO never folded,
    // only the WHY (and the rest of the NOTICE) in the scroll.
    const host = code('src/features/lab/walkthrough/WalkthroughHost.tsx');
    assert.doesNotMatch(host, /foldDo|numberOfLines=\{2\}>\s*<Text style=\{styles\.label\}>/);
    assert.match(host, /<Text style=\{\[styles\.doText, styles\.compactText\]\}>/, 'the compact card shows the whole DO');
    assert.match(host, /<Text style=\{styles\.text\}>\{firstSentence\(noticeOf\.step\.notice\)\[0\]\}<\/Text>/);
    assert.match(host, /const hasScroll = view\.kind === 'intro' \|\| hasWhy;/);
    // The fixed part is the floor of every card. One opt-in exception (2026-12-05, EQ's TYPE
    // card): a Tour card that sets shrinkBeforeDisplay gives it up while its OWN row of
    // settings is open, so it scrolls beside the display part it names instead of on it.
    assert.match(host, /minH: view\.kind === 'tour' && view\.card\.shrinkBeforeDisplay && trayOwn \? 0 : placeH\.fixedH,/);
  });
  it('RATCHET (ready, owner 2026-11-29: "the slider is not undimmed and in a ready state"): no dim over anything a card lights or names, the lane included while a tray is open; no walkDim on its keys', () => {
    const shrink = (r: Rect): Rect => ({ x: r.x + 1, y: r.y + 1, w: r.w - 2, h: r.h - 2 });
    for (const size of SIZES) {
      const bad: string[] = [];
      for (const v of views) {
        const { lit, taps } = place(size, v);
        const holes = [...lit.map((l) => l.rect), ...taps.map((t) => t.rect)];
        const panes = LY.dimPanes(holes, size.W, size.H);
        for (const spot of [...lit, ...taps.map((t) => ({ key: t.key, rect: t.rect }))]) {
          if (panes.some((p) => LY.overlaps(p, shrink(spot.rect)))) bad.push(`${size.name} ${v.id}: a dim pane over ${spot.key}`);
        }
        // walkDim: every key the card names (a key, a slider's key, a tap target) keeps its normal look.
        const resolved = SP.viewAnchors(v.view)
          .map((a) => SP.resolveAnchor(a, 'time', walk.glass))
          .filter((r): r is NonNullable<typeof r> => r != null);
        const named = [...SP.viewAnchors(v.view), ...TT.viewTapTargets(walk, v.view)];
        const keys = SP.focusKeys(resolved, named);
        for (const a of named) {
          const m = /^(key|lane):(.+)$/.exec(a);
          if (m && !keys.includes(m[2])) bad.push(`${size.name} ${v.id}: ${m[2]} would be walkDim`);
        }
      }
      assert.deepEqual(bad, []);
    }
    const host = code('src/features/lab/walkthrough/WalkthroughHost.tsx');
    assert.match(host, /tap: \{ position: 'absolute', borderWidth: 3, borderColor: colors\.amber, borderRadius: 12 \},/, 'the pulse ring is an outline: nothing drawn over the control');
    assert.match(host, /setWalkFocus\(true, focusKeys\(resolved, \[\.\.\.anchors, \.\.\.tapList\]\), !lowLight, `/);
    assert.doesNotMatch(code('src/screens/lab/rack/RackUnit.tsx'), /laneRow[^\n]*opacity/, 'the lane itself is never faded');
  });
  it('the keep-out tiers: controls, tap targets, the dock and the lane are HARD; a display part is SOFT; the reading area is given up first', () => {
    const k = LY.cardKeepOut({
      lit: [
        { rect: R([0, 0, 10, 10]), hard: true, key: 'key:time' },
        { rect: R([0, 20, 10, 10]), hard: false, key: 'glass:out' },
        { rect: R([0, 40, 10, 10]), hard: false, key: 'well:designedResponse' },
      ],
      taps: [R([0, 60, 10, 10])],
      blocks: [R([0, 80, 10, 10])],
      watch: [R([0, 100, 10, 10])],
      avoid: null,
      rolling: false,
      noticeKeys: new Set(),
    });
    assert.deepEqual(k.hard.map((r) => r.y), [0, 80, 60]);
    assert.deepEqual(k.soft.map((r) => r.y), [20, 100]);
    assert.deepEqual(k.may.map((r) => r.y), [40]);
    const host = code('src/features/lab/walkthrough/WalkthroughHost.tsx');
    assert.match(host, /const blocks = \[rel\(dockM\), rel\(laneM\)\]/, 'the host measures the dock and the lane every time');
    // READ MORE (rule 32): while the student has opened the card, only the controls stay clear.
    assert.match(host, /hard: keepOut\.hard,\s*soft: expanded \? \[\] : keepOut\.soft,\s*may: expanded \? \[\] : keepOut\.may,/);
  });
});

describe('15. the guide never says what the screen does not show (owner 2026-11-29: "it says each gray click — but there isn’t any shown")', async () => {
  const RQ = await import('../src/features/lab/walkthrough/requires.ts');
  const walk = DELAY_WALK;
  const step = (id: string) => walk.steps.find((s) => s.id === id)!;
  const has = (reqs: { rule: Rule }[] | undefined, pred: (r: Rule) => boolean) => (reqs ?? []).some((r) => pred(r.rule));
  const isClick = (r: Rule) => 'state' in r && r.state === 'source' && 'eq' in r && r.eq === 'click';
  const isPingpong = (r: Rule) => 'param' in r && r.param === 'pingpong';

  it('RATCHET: every NOTICE and Tour line that names a click, an echo, a lane or a stem declares what it needs', () => {
    const texts = [
      ...walk.steps.map((s) => ({ id: s.id, text: s.notice, reqs: s.requires })),
      ...walk.tour.map((c) => ({ id: `tour.${c.id}`, text: c.line, reqs: c.requires })),
    ];
    for (const t of texts) {
      if (!RQ.DESCRIBES_MARKS.test(t.text)) continue;
      assert.ok(Array.isArray(t.reqs), `${t.id}: "${t.text}" declares no requires`);
      if (/\b(click|clicks|echo|stem|stems)\b/.test(t.text) && t.id !== 'tour.readouts') assert.ok(has(t.reqs, isClick), `${t.id}: names a click / echo / stem but does not need CLICK`);
      if (/\b(lane|lanes)\b/.test(t.text) && t.id.startsWith('delay.')) assert.ok(has(t.reqs, isPingpong), `${t.id}: names a lane but says nothing about PING-PONG`);
    }
    // Every Delay step declares it, even when it needs nothing.
    for (const s of walk.steps) assert.ok(Array.isArray(s.requires), s.id);
  });
  it('the Delay NOTICEs, checked word by word', () => {
    const need = (id: string) => (step(id).requires ?? []).map((r) => JSON.stringify(r.rule)).sort();
    const CLICK = JSON.stringify({ state: 'source', eq: 'click' });
    const MIX50 = JSON.stringify({ param: 'mix', eq: 0.5 });
    // (checklist walk 2026-12-05: the gray click on the OUT side needs MIX below 100% WET and no echo landing on it)
    assert.deepEqual(need('delay.play'), [CLICK, MIX50, JSON.stringify({ param: 'fdbk', lt: 0.75 }), JSON.stringify({ param: 'time', max: 400 })].sort(), 'the gray click leaves at OUT');
    assert.deepEqual(need('delay.slapback'), [JSON.stringify({ param: 'pingpong', eq: 0 }), CLICK, MIX50].sort(), 'one blue echo close behind each gray click: one lane, and a click to stand behind');
    assert.deepEqual(need('delay.quarter'), [JSON.stringify({ param: 'tempo', eq: 120 }), CLICK, MIX50].sort(), 'lands on the next click and covers it: 120 BPM, MIX 50%');
    assert.deepEqual(need('delay.feedback'), [JSON.stringify({ param: 'tempo', eq: 120 }), CLICK].sort());
    assert.deepEqual(need('delay.pingpong'), [JSON.stringify({ param: 'pingpong', eq: 1 }), CLICK].sort());
    assert.deepEqual(need('delay.damping'), [], 'duller repeats, easiest on PINK NOISE: any source');
    assert.equal(walk.paramControls?.tempo, 'src', 'the click tempo lives on the SOURCE key');
    assert.match(code('src/screens/lab/FxLabScreen.tsx'), /source: sources\[sourceIdx\]\.walkKey \?\? sourceKeyForGen\(sources\[sourceIdx\]\.gen\), tempo: labClickBpm \?\? 0 \};/);
  });

  // Checklist walk on screen, 2026-12-05 (the owner's rule of this section, on settings the Tour invites
  // and on a second run of the guide, which starts over MIX 100% WET, FDBK 75% and PING-PONG ON).
  const OPEN = { playing: false, source: 'click', tempo: 120, time: 250, fdbk: 0, mix: 0.5, pingpong: 0, repeatdamping: 6000 };
  it('MIX left at 100% WET: steps 1 to 3 ask for 50% first, and a finished card asks for it back; at the opening settings nothing is asked', () => {
    for (const id of ['delay.play', 'delay.slapback', 'delay.quarter']) {
      assert.deepEqual(RQ.stepDoNow(step(id), OPEN).lead, [], `${id}: the opening settings`);
      const wet = RQ.stepDoNow(step(id), { ...OPEN, mix: 1 });
      assert.deepEqual(wet.lead, ['First, tap MIX and pick 50%.'], id);
      assert.deepEqual(wet.tap, ['key:mix', 'chip:mix'], `${id}: MIX lights and pulses`);
    }
    const done2 = { kind: 'do' as const, at: 20, step: step('delay.quarter'), n: 3, notice: { step: step('delay.slapback'), n: 2, done: true } };
    assert.deepEqual(RQ.viewRestore(done2, { ...OPEN, time: 80, mix: 1 })!.lines, ['Tap MIX and pick 50%.']);
  });
  it('step 1 with an echo landing on the click (FDBK 75%, or TIME 500 ms): the card asks first, so the gray click is there to see at OUT', () => {
    const s1 = step('delay.play');
    assert.deepEqual(RQ.stepDoNow(s1, { ...OPEN, fdbk: 0.75 }).lead, ['First, tap FDBK (FEEDBACK) and pick 0%, 25% or 50%.']);
    assert.deepEqual(RQ.stepDoNow(s1, { ...OPEN, time: 500 }).lead, ['First, tap TIME and drag the slider down to 250 ms (milliseconds).']);
    assert.deepEqual(RQ.stepDoNow(s1, { ...OPEN, time: 500 }).tap, ['key:time', 'lane:time']);
    // The end of a first run: MIX first, then FDBK. PING-PONG is step 2's to ask.
    assert.deepEqual(RQ.stepDoNow(s1, { ...OPEN, mix: 1, fdbk: 0.75, pingpong: 1 }).lead, ['First, tap MIX and pick 50%.', 'Then tap FDBK (FEEDBACK) and pick 0%, 25% or 50%.']);
    // None of the three is named in the step's own finish rule, so the engine does ask for them first.
    assert.deepEqual(s1.done, { all: [{ state: 'source', eq: 'click' }, { state: 'playing' }] });
  });
  it('a second run starts over MIX 100% WET, FDBK 75% and PING-PONG ON: the Tour cards carry no extra lines for it (three of them made THE DISPLAY card cover the display), the steps ask', () => {
    const END = { ...OPEN, mix: 1, fdbk: 0.75, pingpong: 1, repeatdamping: 2000 };
    for (const c of walk.tour) assert.equal(RQ.viewRestore({ kind: 'tour', at: 1, card: c, first: false }, END), null, c.id);
    for (const c of walk.tour) assert.ok((c.requires ?? []).length <= 1, `${c.id}: one line at most under a Tour card`);
    assert.deepEqual(RQ.stepDoNow(step('delay.play'), END).lead.length, 2);
    assert.deepEqual(RQ.stepDoNow(step('delay.slapback'), END).lead, ['First, tap COLOR and pick OFF under PING-PONG.', 'Then tap MIX and pick 50%.']);
  });
  it('the three lines that said what the screen does not show (old words gone, new words there)', () => {
    // FDBK card: at TIME 250 ms the later echoes land on lines already drawn, so no new line appears on OUT.
    const fdbk = walk.tour.find((c) => c.id === 'fdbk')!.line;
    assert.match(fdbk, /More FDBK means more echoes after each click\. Watch the OUT side\.$/);
    assert.doesNotMatch(fdbk, /more echoes after each click on the OUT side/);
    // Step 3: no gray click is in view on OUT once each echo lands on one.
    // Rules 73 + 74 (owner 2026-12-06): the echo covers the click, said as heard; "500 ms is one beat" names what "that" meant.
    assert.match(step('delay.quarter').notice, /each blue echo now covers the next gray click: the echo is heard with that click\. At 120 BPM \(beats per minute\), 500 ms is one beat \(a quarter note\)\.$/);
    // Step 4: DESIGNED RESPONSE draws the click's own line too (4 lines, then 7): the count is of echo lines.
    // Rules 73 + 74 (owner 2026-12-06): the heard claim names FDBK 75% and FDBK 25%; the counts stay 6 and 3.
    assert.match(step('delay.feedback').notice, /^At FDBK 75%, more echoes are heard than at FDBK 25%: DESIGNED RESPONSE in LAB NOTES shows 6 echo lines, not 3\./);
    for (const st of walk.steps) assert.ok(st.notice.length <= T.WALK_BUDGET.notice, st.id);
    for (const c of walk.tour) assert.ok(c.line.length <= T.WALK_BUDGET.tourLine, c.id);
  });

  // ✓ STEP 2 DONE, rolled into step 3 (the owner's screenshot).
  const rolled = { kind: 'do' as const, at: 20, step: step('delay.quarter'), n: 3, notice: { step: step('delay.slapback'), n: 2, done: true } };
  const OK = { playing: false, source: 'click', tempo: 120, time: 80, fdbk: 0, mix: 0.5, pingpong: 0, repeatdamping: 6000 };
  it('step 2 done with SOURCE = SINE: the restore line, not the NOTICE', () => {
    assert.equal(RQ.viewRestore(rolled, OK), null, 'all as the NOTICE says: the NOTICE');
    const r = RQ.viewRestore(rolled, { ...OK, source: 'sine' });
    assert.ok(r);
    assert.equal(r.where, 'notice');
    assert.deepEqual(r.lines, ['Tap SOURCE and pick CLICK 120.']);
    assert.deepEqual(r.tap, ['key:src', 'chip:src'], 'SOURCE lights and pulses');
  });
  it('step 2 done with PING-PONG = ON: the restore line, not the NOTICE', () => {
    const r = RQ.viewRestore(rolled, { ...OK, pingpong: 1 });
    assert.ok(r);
    assert.deepEqual(r.lines, ['Tap COLOR and pick OFF under PING-PONG.']);
    assert.deepEqual(r.tap, ['key:color', 'chip:pingpong']);
    // Both at once (the owner's exact screen): both lines, SOURCE first.
    assert.deepEqual(RQ.viewRestore(rolled, { ...OK, source: 'sine', pingpong: 1 })!.lines.length, 2);
  });
  it('a NEEDS SOUND notice and a Tour card get the same check; a card about the readouts needs nothing', () => {
    const display = walk.tour.find((c) => c.id === 'display')!;
    const t = RQ.viewRestore({ kind: 'tour', at: 1, card: display, first: false }, { ...OK, source: 'pink' });
    assert.ok(t);
    assert.equal(t.where, 'tour');
    assert.match(t.lines[0], /shows as a band, not as separate clicks\. To see the clicks, tap SOURCE and pick CLICK 120\./);
    const readouts = walk.tour.find((c) => c.id === 'readouts')!;
    assert.equal(RQ.viewRestore({ kind: 'tour', at: 2, card: readouts, first: false }, { ...OK, source: 'pink' }), null);
    const listen = { kind: 'listen' as const, at: 30, step: step('delay.damping'), n: 6, done: true };
    assert.equal(RQ.viewRestore(listen, { ...OK, source: 'pink' }), null, 'damping is easiest on PINK NOISE');
  });
  it('wired: the NOTICE swaps to the restore line and back while it is up; it never folds away meanwhile; its controls light and pulse', () => {
    const host = code('src/features/lab/walkthrough/WalkthroughHost.tsx');
    // (2026-11-30, G2: through requires.ts cardAsks, which calls viewRestore with the page's blocked controls)
    assert.match(host, /const rawAsks = view \? cardAsks\(view, state, blocked\) : null;[\s\S]{0,1400}const restore = asks\?\.restore \?\? null;/, 'checked on every render: a change while the NOTICE is up swaps it');
    assert.match(code('src/features/lab/walkthrough/requires.ts'), /const restore = viewRestore\(v, state, blocked\);/);
    assert.match(host, /\{noticeOf && restore\?\.where === 'notice' \? \(/);
    assert.match(host, /!noticeHeldRef\.current && Date\.now\(\) - flipAtRef\.current >= NOTICE_KEEP_USE_MS/);
    // A tap that changes nothing never folds the NOTICE (Pixel 2026-12-15, Flanger step 2): the use only
    // stamps the time, and the fold needs a value that really moved within NOTICE_USE_LINK_MS of it.
    assert.match(host, /onWalkUse\(\(name\) => \{[\s\S]*?lastUseAtRef\.current = Date\.now\(\);\s*\}\),/);
    assert.doesNotMatch(host.slice(host.indexOf('onWalkUse((name) => {'), host.indexOf('onWalkUse((name) => {') + 600), /dropNotice/);
    assert.match(host, /res === 'none' &&\s*valueMoved &&\s*Date\.now\(\) - lastUseAtRef\.current < NOTICE_USE_LINK_MS &&/);
    // The restore's controls first, then a precondition's (section 21), then the card's own.
    // (engine gap A, 2026-11-29: one shared list, tapTargets.ts cardTapTargets, for the host and the placement ratchet)
    assert.match(host, /const tapKey = view \? cardTapTargets\(walk, view, state, blocked\)\.join\('\|'\) : '';/);
    assert.match(code('src/features/lab/walkthrough/tapTargets.ts'), /return \[\.\.\.new Set\(\[\.\.\.\(restore\?\.tap \?\? \[\]\), \.\.\.\(doNow\?\.tap \?\? \[\]\), \.\.\.viewTapTargets\(walk, v\)\]\)\];/);
    assert.match(host, /keep: \[\.\.\.\(view\.kind === 'do' \? \(view\.step\.keep \?\? \[\]\)\.map\(\(k\) => k\.rule\) : \[\]\), \.\.\.\(restore\?\.rules \?\? \[\]\), \.\.\.\(doNow\?\.rules \?\? \[\]\)\],/);
  });
  it('every restore control is a real anchor of the page', () => {
    const ok = validAnchors(walk);
    for (const p of PARAMS) if (!GROUPS.some((g) => g.members.includes(`P.${p.id}`))) ok.add(`chip:${p.name}`);
    ok.add('chip:src');
    const all = [...walk.steps.flatMap((s) => s.requires ?? []), ...walk.tour.flatMap((c) => c.requires ?? [])];
    for (const r of all) for (const a of r.tap ?? []) assert.ok(ok.has(a), a);
  });
});

describe('16. done, then the next task (owner 2026-11-29: "each task/assignment for user needs a more clear done and then next task segue")', async () => {
  const SG = await import('../src/features/lab/walkthrough/segue.ts');
  const walk = DELAY_WALK;
  it('RATCHET: every step says what the student did (doneLine): ≤ 60 characters, their own words, American spelling, no "N of total"', () => {
    for (const s of walk.steps) {
      assert.ok(s.doneLine, `${s.id}: no doneLine`);
      assert.ok(s.doneLine.length <= SG.DONE_LINE_MAX, `${s.id}: ${s.doneLine.length} characters`);
      assert.match(s.doneLine, /^You /, `${s.id}: the student's own words`);
      assert.doesNotMatch(s.doneLine, /\bcolour|\bgrey|\bbehaviour|\bcentre|\bmetre\b/i, s.id);
      assert.doesNotMatch(s.doneLine, /\b\d+ of \d+\b/, s.id);
    }
  });
  it('the handoff label: the step number, never "N of total"; Free play and NEEDS SOUND words', () => {
    assert.equal(SG.nextTaskLabel(3), 'NEXT TASK · STEP 3');
    assert.equal(SG.SEGUE_TEXT.allDone, '✓ ALL TASKS DONE');
    assert.equal(SG.SEGUE_TEXT.nextTaskButton, 'NEXT TASK ›');
    assert.equal(SG.doneAnnouncement(walk.steps[1]), `Done. ${walk.steps[1].doneLine}`);
  });
  it('a needs-sound step that is the LAST step: its button reads FINISH ›, since no task follows (checklist walk 2026-12-05, Delay step 6)', () => {
    const last = walk.steps[walk.steps.length - 1];
    assert.equal(last.id, 'delay.damping');
    assert.equal(last.needsSound, true);
    assert.deepEqual(SG.listenButton(walk.steps.length, walk.steps.length), { text: 'FINISH ›', label: 'Finish' });
    assert.deepEqual(SG.listenButton(1, walk.steps.length), { text: 'NEXT TASK ›', label: 'Next task' });
    const host = code('src/features/lab/walkthrough/WalkthroughHost.tsx');
    assert.match(host, /listen=\{view\.kind === 'listen' \? listenButton\(view\.n, walk\.steps\.length\) : null\}/);
    assert.match(host, /\{primaryLabel \?\? \(view\.kind === 'listen' \? \(listen\?\.text \?\? SEGUE_TEXT\.nextTaskButton\) : WALK_TEXT\.next\)\}<\/Text>/);
  });
  it('RATCHET (pure timing): the next task lights after the NOTICE has had its moment, or at once on a touch of its control', () => {
    // 3 s since owner 2026-11-29 ("NEXT TASK appears too soon"; section 21).
    assert.equal(SG.NEXT_TASK_LIGHT_MS, 3000);
    assert.equal(SG.nextTaskLit({ flipAt: 10_000, now: 10_500, touchedNext: false }), false, 'half a second in: the NOTICE has the eye');
    assert.equal(SG.nextTaskLit({ flipAt: 10_000, now: 12_999, touchedNext: false }), false);
    assert.equal(SG.nextTaskLit({ flipAt: 10_000, now: 13_000, touchedNext: false }), true, 'after 3 s: lit');
    assert.equal(SG.nextTaskLit({ flipAt: 10_000, now: 10_100, touchedNext: true }), true, 'a touch on the next control: lit at once');
    assert.equal(SG.nextTaskLit({ flipAt: 0, now: 5, touchedNext: false }), true, 'nothing just done: lit');
  });
  it('wired: held spots stay dim and do not pulse until lit, but the card is placed clear of them all along (it never moves)', () => {
    const host = code('src/features/lab/walkthrough/WalkthroughHost.tsx');
    assert.match(host, /const nextHeld =\s*view\.kind === 'do' && view\.notice != null && !nextTaskLit\(\{ flipAt: flipAtRef\.current, now: Date\.now\(\), touchedNext \}\);/);
    assert.match(host, /const litShown = L && placed \? L\.lit\.filter\(\(l\) => l\.touch \|\| !heldKeys\.has\(l\.key\)\) : \[\];/);
    assert.match(host, /nextHeld \? tapList\.filter\(\(a\) => \(restore\?\.tap \?\? \[\]\)\.includes\(a\)\) : tapList,/);
    const placed = host.indexOf('const slot: CardSlot | null =');
    assert.ok(placed > 0 && host.indexOf('const nextHeld =') > placed, 'placement is decided before (and without) the hold');
    assert.match(host, /if \(name && nextNamesRef\.current\.has\(usedName\(name\)\)\) setTouchedNext\(true\);/);
  });
  it('RATCHET: no flash without useDecorativeMotion (steady green with motion off); no vibration tick on a finished step (owner 2026-12-05, "each guide step creates and audibe deep click sound")', () => {
    const host = code('src/features/lab/walkthrough/WalkthroughHost.tsx');
    assert.match(host, /const motionOk = useDecorativeMotion\(\);/);
    assert.match(host, /if \(!doneFlash \|\| !motionOk\) return undefined;\s*setFlashOn\(true\);/);
    assert.match(host, /doneGreen=\{motionOk \? flashOn : true\}/);
    assert.doesNotMatch(host, /Haptics|hapticsEnabled/);
    assert.match(host, /AccessibilityInfo\.announceForAccessibility\(unmet\.length \? `\$\{doneAnnouncement\(n\.step\)\} /);
  });
});

describe('17. every instruction says what to tap, what opens and what to pick (owner 2026-11-29: "Tap FDBK and select from setting 0 to 75%")', () => {
  const walk = DELAY_WALK;
  /** Every option label the Delay page draws, read from its source. */
  const labels = (): Set<string> => {
    const out = new Set<string>();
    for (const m of DELAY.matchAll(/\{ label: '([^']+)', value:/g)) out.add(m[1]);
    // FDBK's labels are built: [0, 0.25, 0.5, 0.75].map((f) => `${f * 100}%`).
    assert.match(DELAY, /choices: \[0, 0\.25, 0\.5, 0\.75\]\.map\(\(f\) => \(\{ label: `\$\{f \* 100\}%`, value: f \}\)\)/);
    for (const f of [0, 0.25, 0.5, 0.75]) out.add(`${f * 100}%`);
    // The SOURCE row: srcClick(DELAY_BPM), SRC_PINK, srcSine(220).
    const cfg = code('src/screens/lab/fxLabConfigs.tsx');
    assert.match(cfg, /const srcClick = \(bpm: number\) => \(\{ label: `CLICK \$\{bpm\}`/);
    assert.match(cfg, /const SRC_PINK = \{ label: 'PINK NOISE'/);
    assert.match(cfg, /const srcSine = \(hz: number\) => \(\{ label: `SINE \$\{hz\} Hz`/);
    assert.match(DELAY, /sources: \[srcClick\(DELAY_BPM\), SRC_PINK, srcSine\(220\)\]/);
    assert.match(cfg, /const DELAY_BPM = 120;/);
    for (const l of ['CLICK 120', 'PINK NOISE', 'SINE 220 Hz']) out.add(l);
    return out;
  };
  /** Option-like words in an instruction (a percentage, a named choice). */
  const quoted = (t: string): string[] =>
    [...t.replace(/\b\d+ (to|ms)\b[^.]*?ms/g, '').matchAll(/\d+% WET|\d+%|DARK 2k|TAPE 6k|OFF 20k|ON \(L↔︎?R\)|CLICK \d+|PINK NOISE|SINE \d+ Hz/g)].map((m) => m[0]);
  const texts = () => [
    ...walk.tour.map((c) => ({ id: `tour.${c.id}`, text: c.line, tray: ['fdbk', 'mix', 'color', 'src'].includes(c.id) })),
    // A step's keep hints are part of its instruction: the walk shows them, leading the DO, while needed.
    ...walk.steps.map((s) => ({ id: s.id, text: [...(s.keep ?? []).map((k) => k.hint), s.do].join(' '), tray: (s.tapTargets ?? []).some((a) => a.startsWith('chip:')) })),
  ];

  it('RATCHET: a card or DO that opens a row of settings says so, and says what to pick', () => {
    for (const t of texts()) {
      if (!t.tray) continue;
      if (t.id.startsWith('tour.')) assert.match(t.text, /\brows? of settings opens?\b/, `${t.id}: does not say what opens`);
      assert.match(t.text, /\b[Pp]ick\b/, `${t.id}: does not say what to pick`);
      assert.ok(quoted(t.text).length > 0, `${t.id}: names no setting to pick`);
    }
    // FDBK names every setting, never a compressed range.
    const fdbk = walk.tour.find((c) => c.id === 'fdbk')!;
    assert.match(fdbk.line, /Pick 0%, 25%, 50% or 75%/);
    assert.doesNotMatch(fdbk.line, /for 0 to 75%/);
  });
  it('RATCHET: every option label an instruction quotes is drawn on the page, exactly', () => {
    const ok = labels();
    for (const t of texts()) for (const q of quoted(t.text)) assert.ok(ok.has(q), `${t.id}: "${q}" is not a label on the page`);
    assert.ok(ok.has('ON (L↔︎R)'), 'PING-PONG ON, spelled as on the key');
  });
  it('action → result: the tap first, then (a separate sentence) what changes and where to look', () => {
    for (const c of walk.tour.filter((x) => ['time', 'fdbk', 'mix', 'color', 'src'].includes(x.id))) {
      // TIME is already on the slider: its card says what it does, then the drag.
      assert.match(c.line, c.id === 'time' ? /Drag the slider/ : /^Tap [A-Z]+\b/, `${c.id}: says the action`);
      assert.ok(c.line.split(/(?<=\.)\s+/).length >= 2, `${c.id}: the result is its own sentence`);
      assert.match(c.line, /OUT|IN/, `${c.id}: says where to look`);
    }
    for (const s of walk.steps) assert.ok(s.do.length <= T.WALK_BUDGET.do, `${s.id}: ${s.do.length}`);
    assert.equal(T.WALK_BUDGET.do, 200);
  });
});

describe('18. no card text asserts a value the screen contradicts (owner 2026-11-29: "TIME is already at 500 ms" while it reads 102 ms)', async () => {
  const RQ = await import('../src/features/lab/walkthrough/requires.ts');
  const walk = DELAY_WALK;
  const step4 = walk.steps.find((s) => s.id === 'delay.feedback')!;
  const OK = { playing: false, source: 'click', tempo: 120, time: 500, fdbk: 0.25, mix: 0.5, pingpong: 0, repeatdamping: 20000 };
  it('step 4: "already" only when true; otherwise the restore lines lead, TIME first, then MIX, then the action', () => {
    assert.equal(RQ.stepDoNow(step4, OK).text, step4.do);
    assert.deepEqual(RQ.stepDoNow(step4, OK).lead, []);
    const off = RQ.stepDoNow(step4, { ...OK, time: 102, mix: 1 });
    assert.doesNotMatch(off.text, /already/);
    assert.deepEqual(off.lead, [
      'First, tap TIME and drag the slider all the way up, to 500 ms.',
      'Then tap MIX and pick 50%.',
    ]);
    assert.equal(off.text, 'Tap FDBK and pick 25% from its row of settings, then pick 75%.');
    assert.deepEqual(RQ.stepDoNow(step4, { ...OK, mix: 1 }).lead, ['First, tap MIX and pick 50%.']);
    // The pulse goes the same way: TIME's slider, then MIX, then FDBK.
    assert.deepEqual(step4.tapTargets!.slice(0, 3), ['lane:time', 'key:mix', 'chip:mix']);
  });
  it('RATCHET: a DO says a value is there only in its `given` sentence, which the walk shows only while the step\u2019s keep rules hold', () => {
    for (const s of walk.steps) {
      const rest = s.given ? s.do.slice(s.given.length) : s.do;
      if (s.given) {
        assert.ok(s.do.startsWith(s.given), `${s.id}: the DO starts with its given sentence`);
        assert.ok((s.keep ?? []).length > 0, `${s.id}: a given sentence needs keep rules to check it`);
      }
      assert.doesNotMatch(rest, /\balready\b/, `${s.id}: "already" outside its given sentence`);
      if (!s.given) assert.doesNotMatch(s.do, /\balready\b/, `${s.id}: says a value is already there without a keep check`);
    }
    const host = code('src/features/lab/walkthrough/WalkthroughHost.tsx');
    // (2026-11-30, G2: requires.ts cardAsks runs stepDoNow for a DO, minus asks the card already makes)
    assert.match(host, /const rawDoNow = asks\?\.doNow \?\? null;/); // one First per step: the host then applies leadAfterFirst (owner 2026-12-05)
    assert.match(code('src/features/lab/walkthrough/requires.ts'), /const doNow = v\.kind === 'do' \? stepDoNow\(v\.step, state, \{ asked: restore\?\.where === 'notice' \? restore\.rules : \[\], blocked \}\) : null;/);
    assert.match(host, /\{\(doNow\?\.lead \?\? \[\]\)\.map\(\(l\) => \(/, 'the keep lines lead the DO');
    assert.doesNotMatch(host, /\.\.\.keepHints,/, 'no longer trailing the DO');
  });
});

describe('19. the opening card calms, it does not brief (owner 2026-11-29: "the WHERE TO START instructions (complicated) are intimidating")', async () => {
  const ST2 = await import('../src/features/lab/screenGuide/types.ts');
  const { FX_WALK_LIST } = { FX_WALK_LIST: [DELAY_WALK] };
  /** Control and screen-part words a student has not met yet. */
  const PARTS = /[▸▶ⓘ■]|\b(IN|OUT|TIME|FDBK|MIX|COLOR|SOURCE|CLICK|PING-PONG|REPEAT DAMPING|GUIDE ME|LAB NOTES|DESIGNED RESPONSE)\b/;
  const sentences = (t: string) => t.split(/(?<=[.!?])\s+/).filter((x) => x.trim()).length;
  it('RATCHET: every walk with an opening card has the calm one: learn ≤ 90 characters, ≤ 2 sentences of body, no control or screen-part names', () => {
    for (const w of FX_WALK_LIST) {
      if (!w.intro) continue;
      assert.ok(w.walkIntro, `${w.id}: no calm opening card`);
      const { learn, next } = w.walkIntro;
      assert.ok(learn.length <= 90, `${w.id}: learn line ${learn.length} characters`);
      assert.ok(sentences(`${learn} ${next}`) <= 2, `${w.id}: more than two sentences`);
      assert.doesNotMatch(`${learn} ${next}`, PARTS, `${w.id}: names a control or a screen part`);
    }
    assert.equal(DELAY_WALK.walkIntro!.learn, 'How an echo works, and how to time it to music.');
    assert.equal(DELAY_WALK.walkIntro!.next, 'You’ll set the echoes yourself and see each change as it happens.');
  });
  it('the card shows only that: no WHERE TO START block, no run-again note; START › on the button; the term stays, small', () => {
    const host = code('src/features/lab/walkthrough/WalkthroughHost.tsx');
    const card = host.slice(host.indexOf('{walkIntro ? ('), host.indexOf(') : intro ? ('));
    assert.match(card, /<Text style=\{styles\.lead\}>\{walkIntro\.learn\}<\/Text>/);
    assert.match(card, /<Text style=\{styles\.text\}>\{walkIntro\.next\}<\/Text>/);
    assert.doesNotMatch(card, /SCREEN_INTRO_TEXT\.start|SCREEN_INTRO_WALK_NOTE/);
    assert.match(host, /primaryLabel=\{view\.kind === 'intro' && walk\.walkIntro \? WALK_TEXT\.startOnExplore : undefined\}/);
    assert.match(host, /walkIntro \? styles\.termTitleSmall : null/);
    // The ⓘ guide's own words are untouched.
    assert.match(code('src/screens/lab/delayScreenGuides.ts'), /start: 'Watch ▸ OUT: each gray click comes back once, as a blue echo\. Then GUIDE ME takes you through each control/);
  });
  it('RATCHET: the details moved where they make sense: "watch the OUT side" on THE DISPLAY card; the run-again line on the end card and in SKIP’s confirmation', () => {
    const display = DELAY_WALK.tour.find((c) => c.id === 'display')!;
    assert.match(display.line, /Watch the OUT side\. Each gray click is followed by a blue echo, a copy of it played a moment later\./);
    const host = code('src/features/lab/walkthrough/WalkthroughHost.tsx');
    const free = host.slice(host.indexOf("{view.kind === 'free' ? ("));
    assert.match(free.slice(0, 900), /<Text style=\{styles\.note\}>\{SCREEN_INTRO_WALK_NOTE\}<\/Text>/, 'on the end card');
    assert.match(host, /confirmDialog\(WALK_TEXT\.skipTitle, SCREEN_INTRO_WALK_NOTE, WALK_TEXT\.skipYes, \(\) => end\('skipped'\), \{ cancelText: WALK_TEXT\.skipNo \}\);/);
    assert.match(host, /onSkip=\{\(\) => confirmDialog\(WALK_TEXT\.skipTitle, SCREEN_INTRO_WALK_NOTE, WALK_TEXT\.skipYes, skip, \{ cancelText: WALK_TEXT\.skipNo \}\)\}/, 'the LEARN opening card too');
    assert.match(ST2.SCREEN_INTRO_WALK_NOTE, /GUIDE ME STEP BY STEP/);
  });
});

describe('20. every abbreviation is explained the first time it appears (owner 2026-11-29: "FDBK should include (Feedback) as a word")', async () => {
  const ST3 = await import('../src/features/lab/screenGuide/types.ts');
  const walk = DELAY_WALK;
  const map = walk.abbreviations ?? {};
  /** How each short form shows in the words. */
  const TOKEN: Record<string, RegExp> = { FDBK: /\bFDBK\b/, ms: /\d\s?ms\b/, k: /\d+k\b/, Hz: /\bHz\b/, BPM: /\bBPM\b/ };
  const explained = (t: string, abbr: string) => t.includes(`(${map[abbr]})`) || t.includes(`= ${map[abbr]}`);
  /** The words in the order a student meets them. */
  const inOrder = (): { id: string; text: string }[] => [
    { id: 'opening', text: `${walk.walkIntro!.learn} ${walk.walkIntro!.next}` },
    ...walk.tour.map((c) => ({ id: `tour.${c.id}`, text: c.line })),
    ...walk.steps.flatMap((s) => [
      { id: `${s.id}.do`, text: s.do },
      ...(s.keep ?? []).map((k, i) => ({ id: `${s.id}.keep${i + 1}`, text: k.hint })),
      { id: `${s.id}.done`, text: s.doneLine ?? '' },
      { id: `${s.id}.notice`, text: s.notice },
      { id: `${s.id}.why`, text: s.why },
    ]),
    { id: 'free', text: `${walk.freePlay} ${ST3.SCREEN_INTRO_WALK_NOTE}` },
  ];
  /** Lines that can show at any time: each writes out what it uses. */
  const anyTime = (): { id: string; text: string }[] => [
    ...walk.tour.flatMap((c) => (c.requires ?? []).map((r) => ({ id: `tour.${c.id}.restore`, text: r.restore }))),
    ...walk.steps.flatMap((s) => (s.requires ?? []).map((r) => ({ id: `${s.id}.restore`, text: r.restore }))),
  ];
  it('the map: FDBK (FEEDBACK), ms (milliseconds), k (1,000 hertz), Hz (hertz), BPM (beats per minute)', () => {
    assert.deepEqual(map, { FDBK: 'FEEDBACK', ms: 'milliseconds', k: '1,000 hertz', Hz: 'hertz', BPM: 'beats per minute' });
    for (const a of Object.keys(map)) assert.ok(TOKEN[a], `${a}: no token pattern`);
  });
  it('RATCHET: walking the cards in order, the first card that uses each short form writes it out; a line that can show any time always does', () => {
    for (const abbr of Object.keys(map)) {
      const first = inOrder().find((t) => TOKEN[abbr].test(t.text));
      if (first) assert.ok(explained(first.text, abbr), `${abbr} first appears on ${first.id} without (${map[abbr]})`);
    }
    for (const t of anyTime()) for (const abbr of Object.keys(map)) if (TOKEN[abbr].test(t.text)) assert.ok(explained(t.text, abbr), `${t.id}: ${abbr} not written out`);
    assert.match(walk.tour.find((c) => c.id === 'readouts')!.line, /FDBK \(FEEDBACK\)/);
  });
  it('RATCHET: every ALL-CAPS short word (2–5 letters) in the words is a plain word or an on-screen label, or it is in the map', () => {
    const KNOWN = new Set(['TIME', 'MIX', 'COLOR', 'CLICK', 'PINK', 'NOISE', 'SINE', 'WET', 'OFF', 'ON', 'DARK', 'TAPE', 'PING', 'PONG', 'IN', 'OUT', 'DELAY', 'LAB', 'NOTES', 'GUIDE', 'ME', 'STEP', 'BY', 'TEMPO']);
    const unknown = new Set<string>();
    for (const t of [...inOrder(), ...anyTime()]) for (const m of t.text.matchAll(/\b[A-Z]{2,5}\b/g)) if (!KNOWN.has(m[0]) && !(m[0] in map)) unknown.add(m[0]);
    assert.deepEqual([...unknown], []);
  });
  it('rulebook rule 27 is in the repo copy', () => {
    assert.match(read('docs/walkthrough/CALLOUT_RULEBOOK.md'), /27\. \*\*Explain every abbreviation the first time it appears:\*\* FDBK \(FEEDBACK\)/);
  });
});

describe('21. the change in view, then the next task (owner 2026-11-29: "when I dragged the slider down to 80 it instantly jumped away … I didn’t get to see my change or any acknowledgment")', async () => {
  const SG = await import('../src/features/lab/walkthrough/segue.ts');
  const RQ = await import('../src/features/lab/walkthrough/requires.ts');
  const walk = DELAY_WALK;
  const step = (id: string) => walk.steps.find((s) => s.id === id)!;
  const tourLen = walk.tour.length + (walk.intro ? 1 : 0);
  const OK = { playing: true, source: 'click', tempo: 120, time: 250, fdbk: 0.25, mix: 0.5, pingpong: 0, repeatdamping: 20000 };
  type V = { kind: string; n?: number; notice?: { n: number } };
  /** A runner on step 2 (slapback), as the host makes it. */
  const atStep2 = (over: Partial<typeof OK> = {}) => {
    let s = { ...OK, ...over };
    const r = F.createWalkRunner(walk, s, tourLen + 1, { deferDone: true });
    const g = SG.createDoneGate(() => r);
    const view = () => r.view() as V;
    const feed = (o: Partial<typeof OK>, dragging: boolean, now: number) => {
      s = { ...s, ...o };
      return g.change(s, dragging, now);
    };
    return { r, g, view, feed };
  };

  it('RATCHET (pure timing): a slider DO is judged on finger lift, never mid-drag; then a 1 s beat before the card changes', () => {
    assert.equal(SG.DONE_BEAT_MS, 1000);
    const { g, view, feed } = atStep2({ fdbk: 0 });
    assert.equal(view().n, 2);
    assert.equal(feed({ time: 150 }, true, 1000), 'held');
    assert.equal(feed({ time: 80 }, true, 1100), 'held', 'the finger is still down at 80: not judged');
    assert.equal(view().n, 2, 'the card does not change mid-drag');
    assert.equal(feed({}, false, 1200), 'done', 'the finger lifts at 80: done, the beat starts');
    assert.equal(g.due(), 2200);
    assert.deepEqual([view().kind, view().n], ['do', 2], 'during the beat the card still shows step 2: the change in view');
    assert.equal(feed({ time: 81 }, false, 1500), 'beat');
    assert.equal(g.tick(2199), false);
    assert.equal(view().n, 2);
    assert.equal(g.tick(2200), true, 'one second after the lift the card changes');
    assert.deepEqual([view().n, view().notice?.n], [3, 2], 'then DONE + the NOTICE of step 2, and step 3 next');
    assert.equal(g.due(), null);
  });
  it('RATCHET (pure timing): a drag that passes the target but lifts elsewhere does not count', () => {
    const { view, feed } = atStep2({ fdbk: 0 });
    assert.equal(feed({ time: 80 }, true, 0), 'held');
    assert.equal(feed({ time: 200 }, true, 50), 'held');
    assert.equal(feed({}, false, 100), 'none');
    assert.equal(view().n, 2);
  });
  it('RATCHET (pure timing): a tap on a choice key gets the same beat; NEXT / skip in the beat leaves no beat behind', () => {
    const { r, g, view, feed } = atStep2({ time: 80, fdbk: 0.5 });
    assert.equal(feed({ fdbk: 0 }, false, 0), 'done');
    assert.equal(view().n, 2);
    assert.equal(g.tick(999), false);
    assert.equal(g.tick(1000), true);
    assert.equal(view().n, 3);
    // A beat cut short by the student tapping on: the runner moves, the gate forgets.
    assert.equal(feed({ time: 500, fdbk: 0 }, false, 2000), 'done');
    r.skipStep();
    g.reset();
    assert.equal(g.tick(5000), false, 'no beat left to finish');
  });
  it('RATCHET: a runner without deferDone still changes at once (the engine tests and other hosts)', () => {
    const r = F.createWalkRunner(walk, { ...OK, fdbk: 0 }, tourLen + 1);
    assert.equal(r.setState({ ...OK, fdbk: 0, time: 80 }), true);
    assert.equal((r.view() as V).n, 3);
    assert.equal(r.pending(), false);
  });
  it('wired: the host judges with the finger state, re-judges on lift, holds the beat, and the green ✓ rides motion', () => {
    const host = code('src/features/lab/walkthrough/WalkthroughHost.tsx');
    assert.equal((host.match(/createWalkRunner\([^)]*\{ deferDone: true \}\)/g) ?? []).length, 2, 'both runners defer');
    assert.match(host, /const res = g\.change\(state, draggingRef\.current, Date\.now\(\)\);/);
    assert.match(host, /\}, \[state, dragging, arrival, poke, bump, lightTouch, noteUsed, walk, endBeat\]\);/, 'the lift is a change to judge (and a ▶-already-on arrival, walkPlayAlreadyOn_20261206)');
    assert.match(host, /beatTimer\.current = setTimeout\(endBeat, Math\.max\(0, \(g\.due\(\) \?\? Date\.now\(\)\) - Date\.now\(\)\)\);/);
    assert.match(host, /if \(gateRef\.current\?\.tick\(Date\.now\(\)\)\) \{\s*flipAtRef\.current = Date\.now\(\);\s*setDoneFlash/);
    assert.match(host, /lightTouch\(names\);\s*setBeat\(names\.map\(\(n\) => `bezel:\$\{n\}`\)\);/, 'the readout and display part stay lit');
    assert.match(host, /\{beat && motionOk && L\s*\? L\.lit/, 'the ✓ only with motion on; the beat itself always');
    assert.match(host, /gateRef\.current\?\.reset\(\);\s*if \(beatTimer\.current\) clearTimeout\(beatTimer\.current\);/);
  });

  it('RATCHET: an unmet precondition leads the DO before completion (PING-PONG on before step 2)', () => {
    const s2 = step('delay.slapback');
    const on = RQ.stepDoNow(s2, { ...OK, pingpong: 1 });
    assert.deepEqual(on.lead, ['First, tap COLOR and pick OFF under PING-PONG.']);
    assert.equal(on.text, s2.do);
    assert.deepEqual(on.tap, ['key:color', 'chip:pingpong'], 'its controls pulse first');
    assert.deepEqual(RQ.stepDoNow(s2, OK).lead, [], 'nothing to ask when it holds');
    const { view, feed } = atStep2({ pingpong: 1 });
    assert.equal(feed({ fdbk: 0, time: 80 }, false, 0), 'none', 'the task alone does not count while PING-PONG is on');
    assert.equal(view().n, 2);
    assert.equal(feed({ pingpong: 0 }, false, 100), 'done', 'once it is off, the step is done');
  });
  it('RATCHET: completing a step after its preconditions always shows the real NOTICE (no restore line)', () => {
    const { g, r, feed } = atStep2({ pingpong: 1 });
    feed({ fdbk: 0, time: 80 }, false, 0);
    feed({ pingpong: 0 }, false, 10);
    assert.equal(g.tick(2000), true);
    assert.equal(RQ.viewRestore(r.view(), { ...OK, fdbk: 0, time: 80, pingpong: 0 }), null);
  });
  it('RATCHET: a requirement on a value the DO itself sets is the task, never a "First, …" (step 1 SOURCE, step 5 PING-PONG)', () => {
    assert.deepEqual(RQ.stepDoNow(step('delay.play'), { ...OK, source: 'pink', playing: false }).lead, []);
    assert.deepEqual(RQ.stepDoNow(step('delay.pingpong'), { ...OK, pingpong: 0 }).lead, []);
    const s3 = RQ.stepDoNow(step('delay.quarter'), { ...OK, tempo: 90, fdbk: 0 });
    assert.deepEqual(s3.lead, ['First, tap SOURCE, then drag the slider back to CLICK TEMPO 120 BPM (beats per minute).']);
    // A precondition, then a keep hint: "First, …" then "Then …".
    const s4 = RQ.stepDoNow(step('delay.feedback'), { ...OK, tempo: 90, time: 102, mix: 0.5 });
    assert.deepEqual(s4.lead, [
      'First, tap SOURCE, then drag the slider back to CLICK TEMPO 120 BPM (beats per minute).',
      'Then tap TIME and drag the slider all the way up, to 500 ms.',
    ]);
  });
  it('RATCHET: every step counts only with its requirements met (flow.ts stepRule)', () => {
    for (const s of walk.steps) {
      if (!s.done) continue;
      const rule = JSON.stringify(F.stepRule(s));
      for (const r of s.requires ?? []) assert.ok(rule.includes(JSON.stringify(r.rule)), `${s.id}: ${JSON.stringify(r.rule)} not in its rule`);
    }
  });

  it('RATCHET: NEXT TASK stays hidden (its room kept) until 3 s pass or "NEXT TASK ›" is tapped; its controls light only then', () => {
    assert.equal(SG.NEXT_TASK_LIGHT_MS, 3000);
    assert.equal(SG.nextTaskLit({ flipAt: 1000, now: 3999, touchedNext: false }), false);
    assert.equal(SG.nextTaskLit({ flipAt: 1000, now: 4000, touchedNext: false }), true);
    assert.equal(SG.nextTaskLit({ flipAt: 1000, now: 1001, touchedNext: true }), true, 'the link shows it at once');
    const host = code('src/features/lab/walkthrough/WalkthroughHost.tsx');
    assert.match(host, /nextHidden=\{nextHeld\}\s*onRevealNext=\{\(\) => setTouchedNext\(true\)\}/);
    assert.match(host, /style=\{\[styles\.part, view\.notice && nextHidden \? styles\.nextWaiting : null\]\}/);
    assert.match(host, /nextWaiting: \{ opacity: 0 \},/, 'hidden, its room kept: the card never grows or moves');
    assert.match(host, /importantForAccessibility=\{view\.notice && nextHidden \? 'no-hide-descendants' : 'auto'\}/, 'a screen reader does not read it early');
    // 2026-12-04: the button stays while the NOTICE is up; hidden-phase tap = show the next task (as before),
    // after that = fold the NOTICE away.
    // In the card's foot since 2026-12-20 (G-C: never in a scroll; test/pixelGroupOneFixes_20261220).
    assert.match(host, /view\.kind === 'do' && view\.notice && \(nextHidden \|\| \(onDropNotice != null && !showNext\)\) \? \(\s*<Pressable\s*onPress=\{nextHidden \? onRevealNext : onDropNotice\}/);
    assert.match(host, /<Text style=\{styles\.revealNextText\}>\{SEGUE_TEXT\.nextTaskButton\}<\/Text>/);
    assert.match(host, /\? \[\.\.\.list\(view\.step\.anchor\), \.\.\.\(doNow\?\.tap \?\? \[\]\)\]\.filter/, 'a precondition’s controls wait with the block');
  });

  /** Everything the walk can put on a card. */
  const walkTexts = (w: Walk): { id: string; text: string }[] => [
    ...(w.walkIntro ? [{ id: 'walkIntro', text: `${w.walkIntro.learn} ${w.walkIntro.next}` }] : []),
    ...w.tour.flatMap((c) => [{ id: `tour.${c.id}`, text: c.line }, ...(c.requires ?? []).map((r) => ({ id: `tour.${c.id}.restore`, text: r.restore }))]),
    ...w.steps.flatMap((s) => [
      { id: `${s.id}.do`, text: s.do },
      { id: `${s.id}.notice`, text: s.notice },
      { id: `${s.id}.why`, text: s.why },
      ...(s.doneLine ? [{ id: `${s.id}.doneLine`, text: s.doneLine }] : []),
      ...(s.keep ?? []).map((k, i) => ({ id: `${s.id}.keep${i}`, text: k.hint })),
      ...(s.requires ?? []).map((r, i) => ({ id: `${s.id}.restore${i}`, text: r.restore })),
    ]),
    { id: 'freePlay', text: w.freePlay },
  ];
  const CONDITIONAL = /\bif (it|they|that|this|the \w+) (does|do|is|are|reads?|shows?)( not|n[’']t)\b|\bif not\b|\botherwise\b|\bunless\b/i;
  it('RATCHET: no card carries a fix-it line that may already be satisfied ("if it does not, …"): a `keep` asks only while needed', () => {
    for (const t of walkTexts(walk)) assert.doesNotMatch(t.text, CONDITIONAL, `${t.id}: ${t.text}`);
    assert.match('FDBK needs to read under 75%: if it does not, tap FDBK', CONDITIONAL, 'the pattern catches the old line');
  });
  it('step 3 starts with the real action; FDBK is asked for only while it reads 75% or more', () => {
    const s3 = step('delay.quarter');
    assert.equal(s3.do, 'Drag the TIME slider all the way up, to 500 ms.');
    assert.deepEqual(RQ.stepDoNow(s3, { ...OK, fdbk: 0 }).lead, [], 'FDBK at 0%: no FDBK line at all');
    assert.deepEqual(RQ.stepDoNow(s3, { ...OK, fdbk: 0.75 }).lead, ['First, tap FDBK and pick 0%, 25% or 50%.']);
    assert.ok(s3.keep!.every((k) => JSON.stringify(s3.done).includes(JSON.stringify(k.rule).slice(0, -1))), 'what the keep asks for, the step needs');
  });
  it('rulebook rules 28–31 are in the repo copy', () => {
    const book = read('docs/walkthrough/CALLOUT_RULEBOOK.md');
    assert.match(book, /28\. \*\*Complete a slider on release, then a 1 s beat to see the change\.\*\*/);
    assert.match(book, /29\. \*\*Ask for preconditions before the task\.\*\*/);
    assert.match(book, /30\. \*\*The next task waits for a beat or a tap\.\*\*/);
    assert.match(book, /31\. \*\*Never show a fix-it line that's already satisfied\.\*\*/);
  });
});

// Owner 2026-11-29: "the text ▾ MORE area is really difficult to scroll and
// read. Can we expand the container to make the area larger when needed?"
// Rulebook rule 32: folded words open with a READ MORE button that grows the
// card; the student never has to work a tiny scroll window.
describe('READ MORE opens the card to its full size (rule 32)', () => {
  const host = code('src/features/lab/walkthrough/WalkthroughHost.tsx');
  it('READ MORE is a real button that toggles the card open, with SHOW LESS', () => {
    assert.match(read('src/features/lab/walkthrough/WalkthroughHost.tsx'), /more: '▾ READ MORE',\n\s*less: '▴ SHOW LESS',/);
    assert.match(host, /<Pressable\s+onPress=\{onToggleMore\}[\s\S]{0,200}accessibilityRole="button"/);
    assert.match(host, /onToggleMore=\{\(\) => setExpanded\(\(e\) => !e\)\}/);
    assert.match(host, /moreBtn: \{[^}]*minHeight: 32/);
    // Latched per card: the button's own room changes the fit, so it would blink.
    assert.match(host, /if \(overflows\) setFolded\(true\);/);
    // "&& !squeezed" since 2026-12-04: a card with too little room scrolls every word instead
    // (owner: "the full guided should always be available to read. make it scroll if necessary.").
    assert.match(host, /const moreBtn = hasScroll && onToggleMore != null && \(expanded \|\| \(\(overflows \|\| folded\) && !squeezed\)\);/);
  });
  it('open, the card keeps clear of the controls only, and closes on every new card', () => {
    assert.match(host, /soft: expanded \? \[\] : keepOut\.soft,/);
    assert.match(host, /readouts: expanded \? \[\] : keepOut\.readouts,/);
    assert.match(host, /may: expanded \? \[\] : keepOut\.may,/);
    assert.match(host, /hard: keepOut\.hard,/);
    assert.match(host, /rolling: rolling && !expanded,/);
    assert.match(host, /useEffect\(\(\) => \{\s*setExpanded\(false\);\s*\}, \[viewKey\]\);/);
  });
  it('with only the controls kept clear, the whole card fits over the display', async () => {
    const Lo = await import('../src/features/lab/walkthrough/layout.ts');
    const dock = { x: 0, y: 560, w: 375, h: 107 };
    const display = { x: 10, y: 120, w: 355, h: 200 };
    const shut = Lo.placeCard({ W: 375, H: 667, topLimit: 96, bottomLimit: 667, hard: [dock], soft: [display], cardH: 380, minH: 180 });
    const open = Lo.placeCard({ W: 375, H: 667, topLimit: 96, bottomLimit: 667, hard: [dock], soft: [], cardH: 380, minH: 180 });
    assert.ok(shut.maxHeight < 380, 'folded: beside the display, too short for all of it');
    assert.ok(open.maxHeight >= 380, 'opened: room for every word');
  });
  it('the rulebook in the repo carries rule 32', () => {
    assert.match(read('docs/walkthrough/CALLOUT_RULEBOOK.md'), /32\. \*\*READ MORE opens the card\.\*\*/);
  });
});

// Rule 74 (owner 2026-12-06: "what that means to the AUDIO!"), as test/ownerWording_compression_20261203.test.ts has it:
// every Tour line and step NOTICE that says what the picture does also says, in the same line, what is heard.
describe('rule 74: every picture line also says what is heard', () => {
  const PICTURE = /\bshown\b|\bgap change\b|\bfollow it in blue\b|\becho close behind\b|\bcovers the next gray click\b|\blined up with the clicks\b|\bsplits (?:OUT|into)\b/;
  const HEARD = /\bheard\b|\bhear\b|\bheadphones\b|\bsounds?\b|\blouder\b|\bquieter\b|\bbounce\b|\bduller\b/;
  it('Tour lines and NOTICEs', () => {
    const lines = [...DELAY_WALK.tour.map((c) => ({ id: `tour.${c.id}`, text: c.line })), ...DELAY_WALK.steps.map((s) => ({ id: `${s.id}.notice`, text: s.notice }))];
    const bad = lines.filter((t) => PICTURE.test(t.text) && !HEARD.test(t.text)).map((t) => `${t.id}: ${t.text}`);
    assert.deepEqual(bad, []);
  });
});
