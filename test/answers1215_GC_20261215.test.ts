// Owner answers 2026-12-15 (tap choices in chat), fixer GC: the Grounding lab's pages.
// Each block names the question id from Downloads/2026-12-14_GROUNDING_SAFETY_AUDIT_QUESTIONS.
//
//   D4  Lesson 10: a stopped hum example fades out over about 30 ms (no click).
//   B7  Lesson 1: the SWITCH and VIEW keys show the student's own values while SHORT (DEMO) is on.
//   F4  the four copies of the quick-check card are ONE shared component, with no visible change.
//   B6  the capstone's answers are kept for the visit (memory only).
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

import { STOP_FADE_MS, STOP_FADE_TICK_MS, createStopFade, stopFadeGain, type FadeClock } from '../src/screens/lab/grounding/audio/stopFade.ts';
import { NO_ROUTE_VISIT, forgetCapstoneWork, keepCapstoneWork, keptCapstoneWork, type CapstoneWork } from '../src/screens/lab/grounding/pages/capstoneVisit.ts';

const ROOT = process.cwd();
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
/** Source with comments stripped: a name in a comment proves nothing. */
const code = (p: string) =>
  read(p)
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')
    .replace(/\s\/\/ .*$/gm, '');
const count = (s: string, needle: string) => s.split(needle).length - 1;

const GP = 'src/screens/lab/grounding/';
const PAGES = `${GP}pages/`;
const page = (n: number) => code(`${PAGES}Lesson${String(n).padStart(2, '0')}Page.tsx`);

/* ── D4 ──────────────────────────────────────────────────────────────────── */

/** A clock driven by hand. `tick` is how often a timer can really fire (5 ms in a browser, about 16 ms on a phone). */
function handClock(tick: number) {
  let now = 0;
  let seq = 0;
  const timers = new Map<number, { at: number; fn: () => void }>();
  const clock: FadeClock = {
    now: () => now,
    set: (fn, ms) => {
      const id = ++seq;
      // A timer never fires before its time, and only on a tick.
      timers.set(id, { at: Math.ceil((now + ms) / tick) * tick, fn });
      return id;
    },
    clear: (h) => void timers.delete(h as number),
  };
  const run = (until: number) => {
    while (now < until) {
      now += tick;
      for (const [id, t] of [...timers]) {
        if (t.at <= now && timers.has(id)) {
          timers.delete(id);
          t.fn();
        }
      }
    }
  };
  return { clock, run, pending: () => timers.size, time: () => now };
}

/** A player that records what is done to it. */
function fakePlayer(volume: number, playing: boolean) {
  const log: (number | 'pause')[] = [];
  let v = volume;
  const p = {
    playing,
    get volume() {
      return v;
    },
    set volume(x: number) {
      v = x;
      log.push(x);
    },
    pause() {
      p.playing = false;
      log.push('pause');
    },
  };
  return { p, log };
}

describe('D4: a stopped hum example fades out over about 30 ms instead of being cut', () => {
  const CEILING = 10 ** (-12 / 20);

  it('the fade is about 30 ms, in short steps', () => {
    assert.equal(STOP_FADE_MS, 30);
    assert.ok(STOP_FADE_TICK_MS > 0 && STOP_FADE_TICK_MS <= 10);
  });

  it('the gain runs from 1 down to 0 and never rises', () => {
    assert.equal(stopFadeGain(0), 1);
    assert.equal(stopFadeGain(-1), 1);
    assert.equal(stopFadeGain(1), 0);
    assert.equal(stopFadeGain(2), 0);
    assert.ok(Math.abs(stopFadeGain(0.5) - 0.5) < 1e-12);
    let last = 1;
    for (let i = 0; i <= 100; i++) {
      const g = stopFadeGain(i / 100);
      assert.ok(g >= 0 && g <= 1 && g <= last + 1e-12, `gain at ${i / 100}`);
      last = g;
    }
  });

  for (const [where, tick, steps, latest] of [
    ['in a browser (a step every 5 ms)', 5, 6, 40],
    ['on a phone (timers tick with the screen, about every 16 ms)', 16, 2, 64],
  ] as const) {
    it(`${where}: the level only goes down, the pause comes last, and the level is put back`, () => {
      const h = handClock(tick);
      const { p, log } = fakePlayer(CEILING, true);
      const fade = createStopFade(h.clock);
      fade.stop(p);
      assert.equal(fade.fading, true);
      assert.deepEqual(log, [], 'nothing is cut at the moment of the stop');
      h.run(200);
      const pauseAt = log.indexOf('pause');
      const down = log.slice(0, pauseAt) as number[];
      assert.ok(down.length >= steps, `at least ${steps} steps down, got ${down.length}`);
      let last = CEILING;
      for (const v of down) {
        assert.ok(v <= last + 1e-12, 'the level never rises during the fade');
        assert.ok(v <= CEILING, 'no step is above the output ceiling');
        last = v;
      }
      assert.equal(down[down.length - 1], 0, 'silent before the pause');
      assert.equal(count(log.join(','), 'pause'), 1, 'one pause');
      assert.deepEqual(log.slice(pauseAt), ['pause', CEILING], 'then the level is back to exactly what it was');
      assert.equal(p.volume, CEILING);
      assert.equal(fade.fading, false);
      assert.equal(h.pending(), 0, 'no timer is left running');
    });
    it(`${where}: the whole stop is over within ${latest} ms`, () => {
      const h = handClock(tick);
      const { p, log } = fakePlayer(CEILING, true);
      createStopFade(h.clock).stop(p);
      h.run(STOP_FADE_MS - tick > 0 ? STOP_FADE_MS - tick : 0);
      assert.ok(!log.includes('pause'), 'not paused before the fade has run');
      h.run(latest);
      assert.ok(log.includes('pause'), `paused by ${latest} ms`);
    });
  }

  it('a player that is not sounding is paused at once, and its level is left alone', () => {
    const h = handClock(5);
    const { p, log } = fakePlayer(CEILING, false);
    const fade = createStopFade(h.clock);
    fade.stop(p);
    assert.deepEqual(log, ['pause']);
    assert.equal(fade.fading, false);
    assert.equal(h.pending(), 0);
    // no player at all: nothing happens, nothing throws
    fade.stop(null);
    fade.stop(undefined);
  });

  it('a new start (or the page closing) ends a fade in flight: paused now, level back, and its last step never fires', () => {
    const h = handClock(5);
    const { p, log } = fakePlayer(CEILING, true);
    const fade = createStopFade(h.clock);
    fade.stop(p);
    h.run(10);
    assert.ok(log.length > 0 && !log.includes('pause'));
    fade.end();
    assert.deepEqual(log.slice(-2), ['pause', CEILING]);
    assert.equal(fade.fading, false);
    const n = log.length;
    // the new start plays; the old fade must not touch it again
    p.playing = true;
    h.run(200);
    assert.equal(log.length, n, 'nothing more is done to the player');
    assert.equal(p.playing, true, 'the new start is not paused by the old fade');
    fade.end(); // safe when none runs
    assert.equal(log.length, n);
  });

  it('a second stop while the fade runs does not start it again', () => {
    const h = handClock(5);
    const { p, log } = fakePlayer(CEILING, true);
    const fade = createStopFade(h.clock);
    fade.stop(p);
    h.run(10);
    fade.stop(p);
    assert.equal(h.pending(), 1, 'one timer, the first fade’s');
    h.run(200);
    assert.equal(count(log.join(','), 'pause'), 1);
    assert.equal(p.volume, CEILING);
  });

  it('a released player never makes the stop throw', () => {
    const h = handClock(5);
    const dead = {
      get playing(): boolean {
        throw new Error('released');
      },
      get volume(): number {
        throw new Error('released');
      },
      pause() {
        throw new Error('released');
      },
    };
    const fade = createStopFade(h.clock);
    assert.doesNotThrow(() => fade.stop(dead));
    assert.equal(fade.fading, false);
    // a player that dies during the fade
    let alive = true;
    const dying = {
      playing: true,
      get volume() {
        return CEILING;
      },
      set volume(_v: number) {
        if (!alive) throw new Error('released');
      },
      pause() {
        if (!alive) throw new Error('released');
      },
    };
    fade.stop(dying);
    alive = false;
    assert.doesNotThrow(() => h.run(200));
    assert.equal(fade.fading, false);
    assert.equal(h.pending(), 0);
  });

  it('the fade holds no start: no play, no gate, no import', () => {
    const f = code(`${GP}audio/stopFade.ts`);
    assert.doesNotMatch(f, /\.play\(|requestAudioOutput|startFenced|createAudioPlayer|^import /m);
  });

  describe('the player (audio/humPlayer.ts)', () => {
    const h = code(`${GP}audio/humPlayer.ts`);
    const stop = h.slice(h.indexOf('const stop = useCallback'), h.indexOf('const play = useCallback'));
    const play = h.slice(h.indexOf('const play = useCallback'), h.indexOf('useStopOnClose(stop);'));
    it('a stop goes through the fade, and cuts nothing itself', () => {
      assert.match(h, /import \{ createStopFade, type StopFade \} from '\.\/stopFade';/);
      assert.match(stop, /tokRef\.current\+\+;\s*clipWait\.cancel\(\);\s*stopFade\.stop\(playerRef\.current\);\s*setPending\(false\);/);
      assert.doesNotMatch(stop, /\.pause\(\)/, 'the stop’s only pause is the fade’s');
    });
    it('a new start ends a fade in flight before anything else, so the fade can never pause it', () => {
      const body = play.slice(play.indexOf('=> {') + 4);
      assert.match(body, /^\s*stopFade\.end\(\);\s*try \{\s*playerRef\.current\?\.pause\(\);\s*\} catch \{\}\s*setPlaying\(false\);\s*const t = \+\+tokRef\.current;/);
    });
    it('the page closing ends a fade before the player is released', () => {
      assert.match(h, /clipWait\.cancel\(\);\s*stopFade\.end\(\);\s*subRef\.current\?\.remove\(\);/);
      const close = h.slice(h.indexOf('aliveRef.current = false;'));
      assert.ok(close.indexOf('stopFade.end()') < close.indexOf('p.remove()'));
    });
    it('how a sound starts is untouched: one fenced start, one play(), and a replay still starts from the beginning (G-C-006)', () => {
      assert.match(h, /import \{ startFenced \} from '(\.\.\/)+features\/audio\/startFenced'/);
      assert.equal(count(h, 'startFenced({'), 1);
      assert.equal(h.match(/\.play\(\)/g)?.length, 1);
      assert.match(h, /\} else \{\s*await seekToStart\(p\);\s*\}/);
      assert.match(h, /const p = fenced\.value;\s*p\.play\(\);/);
      // the fade never sets a level of its own in the player file: the ceiling (applyCeiling) is the only level set there
      assert.doesNotMatch(h, /\.volume\s*=/);
    });
    it('the safety stops still reach the player directly (the registry), so the fade never slows them', () => {
      assert.match(h, /p = createAudioPlayer\(\{ uri \}\);\s*applyCeiling\(p\);/);
      assert.match(h, /useStopOnClose\(stop\);/);
      assert.match(h, /useStopWhenSilenced\(playing \|\| pending, stop\);/);
      // applyCeiling adopts the player into the safety registry, whose stop pauses it at once
      assert.match(read('src/features/audio/outputCeiling.ts'), /registerFilePlayer\(player as StoppablePlayer\);/);
    });
    it('Lesson 10 still stops through the player only, and a change only ever stops', () => {
      const p10 = page(10);
      assert.match(p10, /onToggle: \(\) => \(listenOn \? hum\.stop\(\) : startListen\(\)\)/);
      assert.match(p10, /heardRef\.current = heard;\s*stopHum\(\);/);
      assert.doesNotMatch(p10, /createAudioPlayer|\.pause\(\)|\.volume/);
    });
  });
});

/* ── B7 ──────────────────────────────────────────────────────────────────── */

describe('B7: Lesson 1’s SWITCH and VIEW keys show the student’s own values while SHORT (DEMO) is on', () => {
  const p = page(1);
  const key = (id: 'switch' | 'view') => {
    const at = p.indexOf(`id: '${id}',`);
    return p.slice(at, p.indexOf('sticky: true', at));
  };
  it('SWITCH: its word and its lit option come from the student’s own switch, never from the demo', () => {
    const k = key('switch');
    assert.match(k, /valueLabel: sw === 'closed' \? 'CLOSED' : 'OPEN',/);
    assert.match(k, /selectedId: sw,/);
    assert.doesNotMatch(k, /\bclosed \?|short/);
  });
  it('VIEW: its word and its lit option come from the student’s own view, never from the demo', () => {
    const k = key('view');
    assert.match(k, /valueLabel: view === 'ac_dc' \? 'AC \/ DC' : 'CIRCUIT',/);
    assert.match(k, /selectedId: view,/);
    assert.doesNotMatch(k, /shownView|short/);
  });
  it('the drawing and the readouts are still the demo’s: the loop complete, the CIRCUIT view', () => {
    assert.match(p, /const closed = short \|\| sw === 'closed';/);
    assert.match(p, /const shownView: ViewId = short \? 'circuit' : view;/);
    const stage = p.slice(p.indexOf('const stageState'), p.indexOf('const bezel'));
    assert.match(stage, /\bclosed,/);
    assert.match(stage, /view: shownView,/);
  });
  it('picking a value still ends the demo, and picking the value already shown still counts as a pick', () => {
    assert.match(p, /const pickSwitch = \(p: SwitchPos\) => \{\s*endShort\(\);\s*setSw\(p\);\s*setPicks\(\(n\) => n \+ 1\);/);
    assert.match(p, /const pickView = \(v: ViewId\) => \{\s*endShort\(\);\s*setView\(v\);\s*setPicks\(\(n\) => n \+ 1\);/);
    assert.match(key('switch'), /onSelect: \(id\) => pickSwitch\(id === 'closed' \? 'closed' : 'open'\),/);
    assert.match(key('view'), /onSelect: \(id\) => pickView\(id === 'ac_dc' \? 'ac_dc' : 'circuit'\),/);
  });
  it('the guide reads the same own values the keys now show, so a step that asks for one can be seen and done', () => {
    assert.match(p, /useWalkState\(\{ volts, resistance: ohms, switch: sw, view, short, picks \}\)/);
    // every guide step on SWITCH or VIEW asks for a value the key can show
    const data = read(`${GP}data/lesson01.ts`);
    const targets = [...data.matchAll(/target: \{ control: '(switch|view)', value: '([a-z_]+)' \}/g)].map((m) => `${m[1]}=${m[2]}`);
    assert.ok(targets.length >= 2, 'the guide has SWITCH steps');
    for (const t of targets) assert.ok(['switch=open', 'switch=closed', 'view=circuit', 'view=ac_dc'].includes(t), t);
  });
});

/* ── F4 ──────────────────────────────────────────────────────────────────── */

describe('F4: the quick-check card is ONE shared component, drawn by all four groups', () => {
  const files = readdirSync(join(ROOT, PAGES)).filter((f) => f.endsWith('.tsx'));
  const src = Object.fromEntries(files.map((f) => [f, code(`${PAGES}${f}`)]));
  const D = src['DecisionCards.tsx'];
  const quick = D.slice(D.indexOf('export function QuickChecks('), D.indexOf('export type CardAnchors'));

  it('RATCHET: one quick-check card in the lab, in DecisionCards; nobody keeps a copy', () => {
    const holders = (needle: string | RegExp) => files.filter((f) => (typeof needle === 'string' ? src[f].includes(needle) : needle.test(src[f])));
    assert.deepEqual(holders('function CheckCard('), ['DecisionCards.tsx']);
    assert.deepEqual(holders('QUICK CHECKS</Text>'), ['DecisionCards.tsx']);
    assert.deepEqual(holders('✓ Every quick check is answered correctly.'), ['DecisionCards.tsx']);
    assert.deepEqual(holders('Try another answer.'), ['DecisionCards.tsx']);
    assert.deepEqual(holders(/styles\.checkNum\b/), ['DecisionCards.tsx']);
    for (const needle of ['function CheckCard(', 'QUICK CHECKS</Text>', '✓ Every quick check is answered correctly.']) assert.equal(count(D, needle), 1, needle);
    // the styles the three copies carried went with them
    for (const f of ['Lesson01Page.tsx', 'lessonPartsA.tsx', 'groupBParts.tsx']) assert.doesNotMatch(src[f], /^\s*(checkNum|checkPrompt|choiceWrap|choiceMark|whyWrong|tryAgain): \{/m, f);
  });

  it('the one copy: the section head, a card per question, the all-right line, inside the lesson’s own walk anchor', () => {
    // `goalLeft` joined on 2026-12-15 (owner answers D1 + D5, fixer LF): the hands-on step a simulator lesson still asks for.
    assert.match(quick, /export function QuickChecks\(\{\s*checks,\s*anchor,\s*answers,\s*allRight,\s*onPick,\s*goalLeft,\s*\}/);
    assert.match(quick, /<WalkAnchor id=\{anchor\} style=\{styles\.checks\}>\s*<Text style=\{styles\.sectionHead\}>QUICK CHECKS<\/Text>/);
    assert.match(quick, /\{checks\.map\(\(q, i\) => \(\s*<CheckCard key=\{q\.id\} n=\{i \+ 1\} q=\{q\} tried=\{answers\[q\.id\] \?\? \[\]\} onPick=\{\(id\) => onPick\(q\.id, id\)\} \/>\s*\)\)\}/);
    assert.match(quick, /\{allRight \? <Text style=\{styles\.allRight\}>✓ Every quick check is answered correctly\.<\/Text> : null\}/);
    assert.match(quick, /<Text style=\{styles\.checkNum\}>\{right \? `✓ CHECK \$\{n\}` : `CHECK \$\{n\}`\}<\/Text>/);
    assert.match(quick, /<ChoiceList choices=\{q\.choices\} correctId=\{q\.correctId\} tried=\{tried\} onPick=\{onPick\} \/>/);
  });

  it('all four groups draw it: Lesson 1, group A (3, 4, 6), group B (7, 8, 10), the card lessons (2, 5, 9, 11, 12)', () => {
    // Lesson 1
    assert.match(src['Lesson01Page.tsx'], /<QuickChecks\s+checks=\{L\.checks\}\s+anchor="ge\.01\.checks"\s+answers=\{answers\}\s+allRight=\{allRight\}/);
    // group A
    // (each simulator page also hands in its hands-on step still to do: owner answers D1 + D5, fixer LF)
    assert.match(src['lessonPartsA.tsx'], /export function LessonEnd\([\s\S]*?<QuickChecks checks=\{L\.checks\} anchor=\{anchor\} answers=\{answers\} allRight=\{allRight\} onPick=\{onPick\} goalLeft=\{goalLeft\} \/>/);
    for (const n of [3, 4, 6]) assert.match(page(n), new RegExp(`<LessonEnd L=\\{L\\} anchor="ge\\.0${n}\\.checks" answers=\\{answers\\} allRight=\\{allRight\\} onPick=\\{pick\\} goalLeft=\\{goalReached \\|\\| ctx\\.isDone \\? null : goalLine\\(WALK, walkState\\)\\} />`), `Lesson ${n}`);
    // group B
    assert.match(src['groupBParts.tsx'], /export function LessonEnd\([\s\S]*?<QuickChecks\s+checks=\{lesson\.checks\}\s+anchor=\{checksAnchor\}\s+answers=\{answers\}\s+allRight=\{allRight\}/);
    for (const n of [7, 8, 10]) assert.match(page(n), new RegExp(`<LessonEnd lesson=\\{L\\} ctx=\\{ctx\\} checksAnchor="ge\\.${String(n).padStart(2, '0')}\\.checks" goalReached=\\{goalReached\\} goalLeft=\\{goalReached \\|\\| ctx\\.isDone \\? null : goalLine\\(WALK, walkState\\)\\} />`), `Lesson ${n}`);
    // the card lessons
    assert.match(D, /export function CardLessonFrame\([\s\S]*?<QuickChecks checks=\{L\.checks\} anchor=\{checksAnchor\} answers=\{answers\} allRight=\{allRight\} onPick=\{pick\} \/>/);
    for (const n of [2, 5, 9, 11, 12]) assert.match(page(n), /<CardLessonFrame\b/, `Lesson ${n}`);
    // nobody else draws quick checks
    assert.equal(files.filter((f) => src[f].includes('<QuickChecks')).length, 4);
  });

  it('every page still marks itself done from its own answers (the copy only draws)', () => {
    assert.doesNotMatch(quick, /markDone|isDone|useState|useEffect/);
    // The card lessons count on their quick checks; a simulator page also needs its hands-on step done once
    // (owner answers D1 + D5, 2026-12-15, fixer LF: test/answers1215_LF_20261215.test.ts).
    assert.match(src['DecisionCards.tsx'], /if \(allRight && !ctx\.isDone\) ctx\.markDone\(\);/);
    for (const f of ['Lesson01Page.tsx', 'lessonPartsA.tsx', 'groupBParts.tsx']) assert.match(src[f], /if \(allRight && goalReached && !ctx\.isDone\) ctx\.markDone\(\);/, f);
  });

  it('both bugs fixed in each copy on 2026-12-14 stay fixed in the one copy (G2-006, G2-008)', () => {
    assert.match(D, /\{isRightChoice \? \(\/\^Right\\b\/\.test\(c\.why\) \? '' : 'Correct\. '\) : picked \? 'Not quite\. ' : ''\}/);
    assert.match(D, /const stop = !isRightChoice && !c\.cautious && \(critical \|\| !!c\.dangerous\);/);
    assert.match(D, /stop && picked \? \(\s*<View style=\{styles\.stopBox\}/);
    // the rule the three removed copies used (picked, wrong, dangerous) gives the same answer for every quick-check choice
    const one = (picked: boolean, isRight: boolean, c: { dangerous?: true; cautious?: true }) => picked && !isRight && !c.cautious && !!c.dangerous;
    const old = (picked: boolean, isRight: boolean, c: { dangerous?: true }) => picked && !isRight && !!c.dangerous;
    for (const picked of [true, false]) for (const isRight of [true, false]) for (const c of [{}, { dangerous: true as const }]) assert.equal(one(picked, isRight, c), old(picked, isRight, c));
    // …and no quick check of the lab carries `cautious`, the one flag the copies did not read
    for (const f of readdirSync(join(ROOT, `${GP}data`)).filter((x) => /^lesson\d\d\.ts$/.test(x))) {
      const s = code(`${GP}data/${f}`);
      const checks = s.slice(s.lastIndexOf('checks: ['));
      assert.doesNotMatch(checks.slice(0, checks.indexOf('takeaway:') > 0 ? checks.indexOf('takeaway:') : undefined), /\bcautious\??:/, f);
    }
  });

  it('a screen reader never hears "..": the choice’s own full stop is dropped before the label’s ending (Lesson 1’s copy did this)', () => {
    assert.match(D, /accessibilityLabel=\{`\$\{c\.text\.replace\(\/\\\.\$\/, ''\)\}\$\{closed \? /);
  });

  it('NO VISIBLE CHANGE: the one copy’s look is, value for value, the look the three removed copies carried', () => {
    const style = (k: string) => (D.match(new RegExp(`^  ${k}: (\\{.*\\}),$`, 'm')) ?? [])[1];
    const WAS: Record<string, string> = {
      checks: '{ gap: 10 }',
      sectionHead: "{ color: colors.amberLabel, fontFamily: fonts.oswaldMedium, fontSize: 12, letterSpacing: 1.6 }",
      check: "{ borderRadius: 12, borderWidth: 1, borderColor: '#2c2c33', backgroundColor: '#0f0f12', padding: 12, gap: 8 }",
      checkRight: "{ borderColor: 'rgba(55,224,95,0.55)' }",
      checkNum: '{ color: colors.textMuted, fontFamily: fonts.oswaldMedium, fontSize: 11, letterSpacing: 1.4 }',
      checkPrompt: '{ color: colors.textPrimary, fontFamily: fonts.barlowSemiBold, fontSize: 15, lineHeight: 21 }',
      // the copies laid the choices straight into the card (gap 8); the one copy lays them in a list of the same gap
      choices: '{ gap: 8 }',
      choiceWrap: '{ gap: 5 }',
      choice: "{ flexDirection: 'row', gap: 9, alignItems: 'flex-start', borderRadius: 9, borderWidth: 1, borderColor: '#34343c', backgroundColor: '#121216', paddingHorizontal: 10, paddingVertical: 10, minHeight: 44 }",
      choiceRight: "{ borderColor: colors.green, backgroundColor: '#0f2416' }",
      choiceWrong: "{ borderColor: 'rgba(255,138,30,0.7)', backgroundColor: 'rgba(255,138,30,0.07)' }",
      choiceStop: "{ borderColor: 'rgba(255,107,94,0.9)', backgroundColor: 'rgba(60,12,8,0.55)' }",
      choicePressed: '{ opacity: 0.75 }',
      choiceMark: "{ color: colors.textMuted, fontFamily: fonts.oswaldSemiBold, fontSize: 14, lineHeight: 20, width: 14, textAlign: 'center' }",
      choiceText: '{ flex: 1, color: colors.textSecondary, fontFamily: fonts.barlowMedium, fontSize: 14.5, lineHeight: 20 }',
      why: '{ color: colors.textSub, fontFamily: fonts.barlowRegular, fontSize: 13.5, lineHeight: 19, paddingLeft: 33, paddingRight: 4 }',
      whyRight: "{ color: '#bdf5cb' }",
      whyWrong: "{ color: '#ffd0a6' }",
      tryAgain: '{ color: colors.orange, fontFamily: fonts.barlowMedium, fontSize: 13, lineHeight: 18 }',
      allRight: '{ color: colors.green, fontFamily: fonts.barlowSemiBold, fontSize: 14, lineHeight: 20 }',
    };
    for (const [k, v] of Object.entries(WAS)) assert.equal(style(k), v, k);
    assert.match(D, /^const styles = cardStyles;$/m);
  });
});

describe('F4: nothing another lab imports from grounding/pages was taken away by the merge', () => {
  // Node tests do not load the screens, so a missing export is not caught by running them: a lab that imports a
  // name the merge removed renders blank ("Element type is invalid … got: undefined"). This reads the sources.
  const walk = (dir: string): string[] =>
    readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}/${e.name}`) : /\.tsx?$/.test(e.name) ? [`${dir}/${e.name}`] : []));
  /** Every name a file exports (declarations and `export { … }` lists, re-exports included). */
  const exportsOf = (p: string): Set<string> => {
    const s = code(p);
    const names = new Set<string>([...s.matchAll(/^export (?:async )?(?:function|const|let|class|type|interface|enum) (\w+)/gm)].map((m) => m[1]));
    for (const m of s.matchAll(/^export (?:type )?\{([^}]*)\}/gm)) {
      for (const raw of m[1].split(',')) {
        const n = raw.trim().replace(/^type /, '');
        if (n) names.add(n.split(' as ').pop()!.trim());
      }
    }
    return names;
  };
  const resolve = (from: string, spec: string): string | null => {
    const parts = from.split('/').slice(0, -1);
    for (const seg of spec.split('/')) {
      if (seg === '..') parts.pop();
      else if (seg !== '.') parts.push(seg);
    }
    const base = parts.join('/');
    for (const ext of ['.ts', '.tsx']) {
      try {
        readFileSync(join(ROOT, base + ext));
        return base + ext;
      } catch {}
    }
    return null;
  };
  const OTHER_LABS = ['src/screens/lab/safety', 'src/screens/lab/electronics'];
  const importers = OTHER_LABS.flatMap(walk);

  it('every name the Safety and Electronics labs import from grounding/pages/* is exported by the file it is imported from', () => {
    let checked = 0;
    for (const f of importers) {
      const s = code(f);
      for (const m of s.matchAll(/(?:import|export)\s+(?:type\s+)?\{([^}]*)\}\s+from\s+'([^']*grounding\/pages\/[^']*)'/g)) {
        const target = resolve(f, m[2]);
        assert.ok(target, `${f}: ${m[2]} is not a file`);
        const have = exportsOf(target!);
        for (const raw of m[1].split(',')) {
          const n = raw.trim().replace(/^type /, '').split(' as ')[0].trim();
          if (!n) continue;
          checked++;
          assert.ok(have.has(n), `${f} imports { ${n} } from ${target}, which no longer exports it`);
        }
      }
    }
    assert.ok(checked >= 60, `only ${checked} imported names were found: the scan is not reading the imports`);
  });

  it('the quick-check card keeps its old path and its old props: lessonPartsA hands on the one copy', () => {
    const A = code(`${PAGES}lessonPartsA.tsx`);
    const D = code(`${PAGES}DecisionCards.tsx`);
    assert.match(A, /^export \{ CheckCard \} from '\.\/DecisionCards';$/m);
    assert.match(code(`${PAGES}groupBParts.tsx`), /^export \{ CheckCard \} from '\.\/DecisionCards';$/m);
    assert.match(D, /^export function CheckCard\(\{ n, q, tried, onPick \}: \{ n: number; q: QuickCheck; tried: readonly string\[\]; onPick: \(id: string\) => void \}\) \{$/m);
    // the two labs that draw their own QUICK CHECKS section around it, called as they call it
    for (const f of ['src/screens/lab/safety/pages/groupCParts.tsx', 'src/screens/lab/electronics/pages/lessonParts.tsx']) {
      const s = code(f);
      assert.match(s, /import \{ CheckCard, [^}]*\} from '\.\.\/\.\.\/grounding\/pages\/lessonPartsA';/, f);
      assert.match(s, /<CheckCard key=\{q\.id\} n=\{i \+ 1\} q=\{q\} tried=\{answers\[q\.id\] \?\? \[\]\} onPick=\{\(id\) => onPick\(q\.id, id\)\} \/>/, f);
    }
  });

  it('every look the other labs read from a grounding style sheet is still a key of that sheet', () => {
    const keysOf = (p: string, sheet: string) => {
      const s = code(p);
      const from = s.indexOf(`export const ${sheet} = StyleSheet.create({`);
      assert.ok(from >= 0, `${p}: ${sheet}`);
      return new Set([...s.slice(from, s.indexOf('\n});', from)).matchAll(/^  (\w+): /gm)].map((m) => m[1]));
    };
    const part = keysOf(`${PAGES}lessonPartsA.tsx`, 'partStyles');
    const card = keysOf(`${PAGES}DecisionCards.tsx`, 'cardStyles');
    let used = 0;
    for (const f of importers) {
      const s = code(f);
      // partStyles reaches the other labs from lessonPartsA (directly, or handed on by electronics/pages/lessonParts)
      if (/\bpartStyles\b/.test(s)) for (const m of s.matchAll(/\bpartStyles\.(\w+)/g)) (used++, assert.ok(part.has(m[1]), `${f}: partStyles.${m[1]} is gone from lessonPartsA`));
      if (/\bcardStyles\b/.test(s)) for (const m of s.matchAll(/\bcardStyles\.(\w+)/g)) (used++, assert.ok(card.has(m[1]), `${f}: cardStyles.${m[1]} is gone from DecisionCards`));
    }
    assert.ok(used >= 20, `only ${used} uses found`);
    // the quick-check looks under their old names ARE the one copy's, not a second set of values
    const A = code(`${PAGES}lessonPartsA.tsx`);
    for (const k of ['checks', 'check', 'checkRight', 'checkNum', 'checkPrompt', 'choiceWrap', 'choice', 'choiceRight', 'choiceWrong', 'choicePressed', 'choiceMark', 'choiceText', 'why', 'whyRight', 'whyWrong', 'tryAgain', 'allRight']) {
      assert.match(A, new RegExp(`^  ${k}: cardStyles\\.${k},$`, 'm'), k);
      assert.ok(card.has(k), k);
    }
  });

  it('the two other labs’ quick checks carry no flag the removed copy did not read (same STOP WORK result as before)', () => {
    for (const lab of ['src/screens/lab/safety/data', 'src/screens/lab/electronics/data']) {
      for (const f of readdirSync(join(ROOT, lab)).filter((x) => x.endsWith('.ts'))) {
        const s = code(`${lab}/${f}`);
        const at = s.lastIndexOf('checks: [');
        if (at < 0) continue;
        const end = s.indexOf('\n  ],', at);
        assert.doesNotMatch(s.slice(at, end > 0 ? end : undefined), /\bcautious\??:/, `${lab}/${f}`);
      }
    }
  });
});

/* ── B6 ──────────────────────────────────────────────────────────────────── */

describe('B6: the capstone’s answers are kept for the visit (memory only)', () => {
  const work = (over: Partial<CapstoneWork> = {}): CapstoneWork => ({ answers: { c01: 'a', c02: 'b' }, result: null, missing: [], attempt: 1, ...over });
  const allDone = () => true;
  const scored = { passed: false, correct: 9, wrong: ['c03'], wrongCritical: [], criticalAllCorrect: true } as unknown as CapstoneWork['result'];

  it('following a link and coming back in the same visit finds the answers, the result and the attempt as they were', () => {
    forgetCapstoneWork();
    assert.equal(keptCapstoneWork('route-1', allDone), null, 'nothing kept yet');
    keepCapstoneWork('route-1', work({ result: scored, attempt: 2, missing: ['c09'] }), [0, 3]);
    const back = keptCapstoneWork('route-1', allDone);
    assert.deepEqual(back, { answers: { c01: 'a', c02: 'b' }, result: scored, missing: ['c09'], attempt: 2 });
    // still there on a second return (several links, one after the other)
    assert.deepEqual(keptCapstoneWork('route-1', allDone), back);
  });

  it('what is handed back is a copy: changing it changes nothing that is kept', () => {
    forgetCapstoneWork();
    const mine = work();
    keepCapstoneWork('route-1', mine, []);
    mine.answers.c01 = 'z';
    mine.missing.push('c05');
    const back = keptCapstoneWork('route-1', allDone)!;
    assert.deepEqual(back.answers, { c01: 'a', c02: 'b' });
    back.answers.c02 = 'z';
    assert.deepEqual(keptCapstoneWork('route-1', allDone)!.answers, { c01: 'a', c02: 'b' });
  });

  it('leaving the lab ends the visit: a new visit starts clean, and the old work is gone for good', () => {
    forgetCapstoneWork();
    keepCapstoneWork('route-1', work(), []);
    assert.equal(keptCapstoneWork('route-2', allDone), null, 'a new route key is a new visit');
    assert.equal(keptCapstoneWork('route-1', allDone), null, 'and the old visit’s work was dropped, not parked');
  });

  it('START OVER drops it: a page that counted as done when it was kept no longer does', () => {
    forgetCapstoneWork();
    keepCapstoneWork('route-1', work(), [0, 3, 12]);
    const afterStartOver = () => false;
    assert.equal(keptCapstoneWork('route-1', afterStartOver), null);
    assert.equal(keptCapstoneWork('route-1', allDone), null, 'dropped, not handed back later');
    // more pages done since (never fewer) is not a START OVER
    keepCapstoneWork('route-1', work(), [0]);
    assert.notEqual(keptCapstoneWork('route-1', (i) => i === 0 || i === 4), null);
    // one of them gone is
    assert.equal(keptCapstoneWork('route-1', (i) => i === 4), null);
  });

  it('the lab screen’s direct way (PagedLab onStartOver) drops it whatever the page marks say', () => {
    keepCapstoneWork('route-1', work(), []);
    forgetCapstoneWork();
    assert.equal(keptCapstoneWork('route-1', allDone), null);
  });

  it('with no navigation route (the dev harness) the page is one visit', () => {
    forgetCapstoneWork();
    assert.equal(NO_ROUTE_VISIT, 'no-route');
    keepCapstoneWork(NO_ROUTE_VISIT, work(), []);
    assert.notEqual(keptCapstoneWork(NO_ROUTE_VISIT, allDone), null);
    forgetCapstoneWork();
  });

  describe('the page (CapstonePage.tsx)', () => {
    const c = code(`${PAGES}CapstonePage.tsx`);
    const v = code(`${PAGES}capstoneVisit.ts`);
    it('the visit is the lab screen’s route key (the house meaning of a visit)', () => {
      assert.match(c, /import \{ NavigationRouteContext \} from '@react-navigation\/native';/);
      assert.match(c, /const visit = useContext\(NavigationRouteContext\)\?\.key \?\? NO_ROUTE_VISIT;/);
    });
    it('it opens with this visit’s kept work, and keeps the work on every change', () => {
      assert.match(c, /const \[start\] = useState\(\(\) => keptCapstoneWork\(visit, \(i\) => !!ctx\.isPageDone\?\.\(i\)\)\);/);
      assert.match(c, /useState<Record<string, string>>\(start\?\.answers \?\? \{\}\);/);
      assert.match(c, /useState<CapstoneResult \| null>\(start\?\.result \?\? null\);/);
      assert.match(c, /useState<string\[\]>\(start\?\.missing \?\? \[\]\);/);
      assert.match(c, /useState\(start\?\.attempt \?\? 1\);/);
      assert.match(c, /keepCapstoneWork\(visit, \{ answers, result, missing, attempt \}, done\);[\s\S]{0,200}?\}, \[visit, answers, result, missing, attempt\]\);/);
      assert.match(c, /for \(let i = 0; i <= last; i\+\+\) if \(ctx\.isPageDone\?\.\(i\)\) done\.push\(i\);/);
    });
    it('TAKE IT AGAIN still starts a fresh attempt', () => {
      assert.match(c, /const retake = \(\) => \{\s*setAnswers\(\{\}\);\s*setResult\(null\);\s*setMissing\(\[\]\);\s*setAttempt\(\(n\) => n \+ 1\);/);
    });
    it('the link the answers must survive is still the review’s "Taught in Lesson N ›"', () => {
      assert.match(c, /const go = idx !== undefined && ctx\.goTo \? \(\) => ctx\.goTo\?\.\(idx\) : undefined;/);
      assert.match(c, /\{`Taught in Lesson \$\{lesson\.num\}: \$\{lesson\.title\} ›`\}/);
    });
    it('MEMORY ONLY: nothing is stored and nothing is credited by it; a pass is still only ctx.markDone', () => {
      for (const s of [c, v]) assert.doesNotMatch(s, /createLocalStore|AsyncStorage|localStorage|SecureStore|expo-sqlite|supabase|markLabUnit|labCompletion|holdSessionWork/);
      assert.doesNotMatch(v, /markDone|^import (?!type )/m, 'the memory imports nothing that runs and marks nothing');
      assert.equal(count(c, 'ctx.markDone()'), 1);
      assert.match(c, /if \(rec\.added && !ctx\.isDone\) ctx\.markDone\(\);/);
    });
  });
});
