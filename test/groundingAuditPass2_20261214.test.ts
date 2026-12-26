/**
 * Grounding & Electrical Fundamentals — audit pass 2 of 2026-12-14, pinned
 * (PASS2_GROUNDING: findings G2-001 … G2-046). One receipt, at least, for
 * every finding that was applied; each fails if its fix is taken back.
 *
 * G2-003 (a kept setting is part of the done rule) is pinned in
 * test/walkthroughGrounding_20261214.test.ts and is not repeated here.
 * Held, so not pinned as changed: G2-020, G2-046, the meter word of G2-036,
 * the "bars" string and the key-text factor of G2-043, the `watches:` label
 * of G2-033.
 *
 *   1. G2-001: every pick is a change the guide sees (one pin per rack page);
 *   2. the stop-work mark: the careful wrong answer is not a failure (G2-007,
 *      and it does nothing in the Safety lab), the rack quick checks read
 *      `dangerous` (G2-008), six more choices carry it (G2-009), the
 *      capstone's review list reads it (G2-010);
 *   3. the words: what each finding asked for, and the old wording gone;
 *   4. the pages and drawings: code fixes read from the source.
 *
 * wording updated 2026-12-24, text audit
 * wording updated 2026-12-25, owner "Approve all"
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = process.cwd();
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
/** Source with comments stripped: a word in a comment proves nothing. */
const code = (p: string) =>
  read(p)
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');

// Some lab files import without extensions (the calc tests' hook).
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
type AnyRec = Record<string, any>;

const LESSONS: AnyRec[] = [];
for (let n = 1; n <= 12; n++) {
  const nn = String(n).padStart(2, '0');
  LESSONS.push((await import(`${G}data/lesson${nn}.ts`))[`LESSON_${nn}`]);
}
const CAP = await import(`${G}data/capstone.ts`);
const GUIDES: Record<string, AnyRec> = {
  ...(await import(`${G}groundingScreenGuides.ts`)).GROUNDING_SCREEN_GUIDES,
  ...(await import(`${G}groundingScreenGuidesA.ts`)).GROUNDING_SCREEN_GUIDES_A,
  ...(await import(`${G}groundingScreenGuidesB.ts`)).GROUNDING_SCREEN_GUIDES_B,
  ...(await import(`${G}groundingScreenGuidesC.ts`)).GROUNDING_SCREEN_GUIDES_C,
};
const { GROUNDING_WALKS } = await import(`${G}pages/groundingGuides.ts`);
const { sameWalkState } = await import('../src/features/lab/walkthrough/useWalkState.ts');
const M1 = await import(`${G}art/circuit/model.ts`);
const M4 = await import(`${G}art/faultPaths/model.ts`);
const FAULT = await import(`${G}engine/evaluateFaultScenario.ts`);
const M6 = await import(`${G}art/balanced/model.ts`);
const DIFF = await import(`${G}engine/differentialSignal.ts`);
const TREE = await import(`${G}art/faultTree/geometry.ts`);
const PLAN = await import(`${G}art/stagePlan/geometry.ts`);

const lesson = (n: number): AnyRec => LESSONS[n - 1];
const all = (n: number): string => JSON.stringify(lesson(n));
const stateOf = (n: number, id: string): AnyRec => lesson(n).interaction.states.find((s: AnyRec) => s.id === id);
const cardOf = (n: number, id: string): AnyRec => lesson(n).interaction.cards.find((c: AnyRec) => c.id === id);
const checkOf = (n: number, id: string): AnyRec => lesson(n).checks.find((c: AnyRec) => c.id === id);
const choiceOf = (set: AnyRec, id: string): AnyRec => set.choices.find((c: AnyRec) => c.id === id);
const tourOf = (n: number, id: string): string => lesson(n).tour.find((t: AnyRec) => t.id === id).says;
const stepOf = (n: number, id: string): AnyRec => lesson(n).walkthrough.find((s: AnyRec) => s.id === id);
const walkStep = (n: number, id: string): AnyRec => GROUNDING_WALKS[n].steps.find((s: AnyRec) => s.id === `ge.${String(n).padStart(2, '0')}.${id}`);
const capItem = (id: string): AnyRec => (CAP.CAPSTONE as AnyRec[]).find((i) => i.id === id)!;
const guideText = (id: string): string => JSON.stringify(GUIDES[id]);
const page = (n: number): string => code(`${GP}pages/Lesson${String(n).padStart(2, '0')}Page.tsx`);
const has = (t: string, s: string, where: string) => assert.ok(t.includes(s), `${where}: missing “${s}”`);
const gone = (t: string, s: string, where: string) => assert.ok(!t.includes(s), `${where}: still says “${s}”`);

/* ── 1. G2-001 ─────────────────────────────────────────────────────────── */

describe('1. G2-001: a pick of the option that is already selected is still a change the guide sees', () => {
  it('why it works: the page reports the same object while nothing changed, and a counted pick is a change', () => {
    const before = { switch: 'closed', view: 'circuit' };
    assert.equal(sameWalkState(before, { switch: 'closed', view: 'circuit' }), true, 'picking CLOSED on a closed switch reports nothing');
    assert.equal(sameWalkState({ ...before, picks: 0 }, { ...before, picks: 1 }), false, 'with the pick counted, it does');
  });

  /** Every `onSelect:` of a page's dock keys, with the handler text that follows it. */
  const handlers = (src: string): string[] => src.split('onSelect:').slice(1).map((h) => h.slice(0, h.search(/\n {4}\},?\n|\n {2}\];/) + 1 || 400));
  const COUNTS = /\bbump\(\)|setPicks\(\(n\) => n \+ 1\)|\bpick(Switch|View)\(/;
  const RACK: [n: number, report: RegExp, keys: number][] = [
    [1, /useWalkState\(\{ volts, resistance: ohms, switch: sw, view, short, picks \}\)/, 2],
    [3, /useWalkState\(\{ state: stateId \?\? undefined, circuit: placing\.circuit, strip_b: Number\(stripB\), upstream, picks \}\)/, 3],
    [4, /useWalkState\(\{ case: caseId, picks \}\)/, 1],
    [6, /useWalkState\(\{ noise, mismatch, source, job: jobDone\(job\) \? job : undefined, picks \}\)/, 1],
    [7, /useWalkState\(\{ config: view, picks \}\)/, 2],
    [8, /useWalkState\(\{ scenario, paths: paths \? 'on' : 'off', picks \}\)/, 1],
    [10, /useWalkState\(\{ sound, region, ab, listen: listenOn \? 'on' : 'off', picks \}\)/, 3],
  ];
  for (const [n, report, keys] of RACK) {
    it(`Lesson ${n}: every tap key counts its pick, and the page reports the count`, () => {
      const p = page(n);
      assert.match(p, /const \[picks, setPicks\] = useState\(0\);/);
      assert.match(p, report);
      const hs = handlers(p);
      assert.equal(hs.length, keys, `Lesson ${n}: ${keys} tap key(s)`);
      hs.forEach((h, i) => assert.match(h, COUNTS, `Lesson ${n}: tap key ${i + 1} does not count its pick: ${h.slice(0, 120)}`));
    });
  }
  it('Lesson 1: SWITCH and VIEW count in their own pick functions', () => {
    const p = page(1);
    assert.match(p, /const pickSwitch = \(p: SwitchPos\) => \{\s*endShort\(\);\s*setSw\(p\);\s*setPicks\(\(n\) => n \+ 1\);\s*\};/);
    assert.match(p, /const pickView = \(v: ViewId\) => \{\s*endShort\(\);\s*setView\(v\);\s*setPicks\(\(n\) => n \+ 1\);\s*\};/);
  });
  it('Lesson 3: a tap on an equipment card counts too', () => {
    assert.match(page(3), /onPress=\{\(\) => \(bump\(\), setPlacing\(\(p\) => tapCard\(p, e\.id\)\)\)\}/);
  });
  it('Lesson 6: a cable pick and a JOB chip count too', () => {
    const p = page(6);
    assert.match(p, /const pickCable = [^\n]*\{\s*bump\(\);/);
    assert.match(p, /onPress=\{\(\) => \(bump\(\), setJob\(j\.id\)\)\}/);
  });
});

/* ── 2. the stop-work mark ─────────────────────────────────────────────── */

describe('2. the stop-work mark', () => {
  const D = code(`${GP}pages/DecisionCards.tsx`);

  it('G2-007: on the two inspection cards whose fault is found unplugged, the more careful ESCALATE is not shown as a failure', () => {
    assert.match(code(`${GP}labTypes.ts`), /cautious\?: true;/);
    assert.match(D, /const stop = !isRightChoice && !c\.cautious && \(critical \|\| !!c\.dangerous\);/);
    const flagged: string[] = [];
    const sets: AnyRec[] = [...(CAP.CAPSTONE as AnyRec[])];
    for (const l of LESSONS) {
      sets.push(...l.checks);
      if (l.interaction.kind === 'cards') sets.push(...l.interaction.cards);
    }
    for (const s of sets)
      for (const c of s.choices)
        if (c.cautious) {
          flagged.push(`${s.id}.${c.id}`);
          assert.notEqual(c.id, s.correctId, `${s.id}: a right answer marked cautious`);
          assert.notEqual(c.dangerous, true, `${s.id}.${c.id}: cautious and dangerous at once`);
        }
    assert.deepEqual(flagged, ['l05_card_crushed.c_escalate', 'l05_card_no_pin.c_escalate']);
    for (const id of ['l05_card_crushed', 'l05_card_no_pin']) {
      assert.equal(cardOf(5, id).critical, true, `${id} is still a stop-work card`);
      assert.notEqual(cardOf(5, id).correctId, 'c_escalate');
    }
    // The live card keeps it: escalating is right there, keeping or removing is the failure.
    assert.equal(cardOf(5, 'l05_card_exposed').choices.some((c: AnyRec) => c.cautious), false);
  });

  it('G2-007: in the Safety lab the flag is set once (pass 1B, S-TXT2-002: Lesson 13’s blunt in-ear refusal) and nowhere else', () => {
    const walk = (dir: string): string[] =>
      readdirSync(join(ROOT, dir)).flatMap((f) => {
        const p = `${dir}/${f}`;
        return statSync(join(ROOT, p)).isDirectory() ? walk(p) : /\.tsx?$/.test(f) ? [p] : [];
      });
    const files = walk('src/screens/lab/safety');
    assert.ok(files.length > 0);
    // Pass 1B (S-TXT2-002): the Safety card pages honour the flag now, and one reply carries it. Any other use is a new decision.
    const setters = files.filter((f) => /\bcautious\??:/.test(code(f)));
    assert.deepEqual(setters, ['src/screens/lab/safety/data/lesson13.ts']);
    assert.equal(code(setters[0]).split('cautious: true').length - 1, 1);
    // Without the flag the rule is the old rule, word for word.
    const stop = (isRight: boolean, critical: boolean, c: { dangerous?: true; cautious?: true }) => !isRight && !c.cautious && (critical || !!c.dangerous);
    const old = (isRight: boolean, critical: boolean, c: { dangerous?: true }) => !isRight && (critical || !!c.dangerous);
    for (const isRight of [true, false]) for (const critical of [true, false]) for (const c of [{}, { dangerous: true as const }]) assert.equal(stop(isRight, critical, c), old(isRight, critical, c));
  });

  // Owner answer F4 (2026-12-15): the rack lessons no longer keep a copy of the quick-check card. They draw the
  // lab's one copy (DecisionCards.QuickChecks), so both fixes are pinned THERE, once, and each of the three files
  // is pinned to hold no copy of its own that could drift again.
  const RACK_CHECKS = [`${GP}pages/Lesson01Page.tsx`, `${GP}pages/lessonPartsA.tsx`, `${GP}pages/groupBParts.tsx`];
  for (const f of RACK_CHECKS) {
    it(`G2-006 + G2-008: ${f.split('/').pop()}: draws the one QUICK CHECKS and keeps no copy of its own`, () => {
      const s = code(f);
      assert.match(s, /import \{ QuickChecks(, cardStyles)? \} from '\.\/DecisionCards';/);
      assert.equal(s.split('<QuickChecks').length - 1, 1);
      assert.doesNotMatch(s, /function CheckCard|'Correct\. '|'Not quite\. '|c\.dangerous|stopBox|Try another answer/);
    });
  }
  it('G2-006 + G2-008: the one copy has both fixes: no "Correct. Right."; a dangerous wrong pick gets the STOP WORK box', () => {
    assert.match(D, /\{isRightChoice \? \(\/\^Right\\b\/\.test\(c\.why\) \? '' : 'Correct\. '\) : picked \? 'Not quite\. ' : ''\}/);
    assert.doesNotMatch(D, /\{isRightChoice \? 'Correct\. ' : picked \? 'Not quite\. ' : ''\}/);
    assert.match(D, /const stop = !isRightChoice && !c\.cautious && \(critical \|\| !!c\.dangerous\);/);
    assert.match(D, /const tone = picked \? \(isRightChoice \? 'right' : stop \? 'stop' : 'wrong'\) : 'idle';/);
    assert.match(D, /stop && picked \? \(\s*<View style=\{styles\.stopBox\}[\s\S]{0,400}?STOP WORK<\/Text>[\s\S]{0,200}?<Text style=\{styles\.stopText\}>\{whyInStopBox\(c\.why\)\}<\/Text>/);
    // and it is the copy the quick checks use
    const quick = D.slice(D.indexOf('export function QuickChecks('), D.indexOf('export type CardAnchors'));
    assert.match(quick, /<CheckCard key=\{q\.id\} n=\{i \+ 1\} q=\{q\} tried=\{answers\[q\.id\] \?\? \[\]\} onPick=\{\(id\) => onPick\(q\.id, id\)\} \/>/);
    assert.match(quick, /<ChoiceList choices=\{q\.choices\} correctId=\{q\.correctId\} tried=\{tried\} onPick=\{onPick\} \/>/);
  });
  it('G2-006: every right quick-check answer of the rack lessons starts "Right", so none prints "Correct. Right."', () => {
    for (const n of [1, 3, 4, 6, 7, 8, 10]) for (const q of lesson(n).checks) assert.match(choiceOf(q, q.correctId).why, /^Right\b/, `${q.id}`);
  });
  it('G2-008: the pieces the rack quick checks borrow are exported by DecisionCards', () => {
    assert.match(D, /export const STOP_RED\b/);
    assert.match(D, /export function StopGlyph\b/);
    assert.match(D, /export const cardStyles\b|export \{[^}]*\bcardStyles\b/);
  });

  it('G2-009: six wrong answers that keep people touching gear after a tingle or shock carry the stop-work mark', () => {
    const six: [string, AnyRec, string][] = [
      ['l08_q2', checkOf(8, 'l08_q2'), 'b_isolator'],
      ['l08_q2', checkOf(8, 'l08_q2'), 'c_finish'],
      ['l11_q1', checkOf(11, 'l11_q1'), 'a_levels'],
      ['l11_q1', checkOf(11, 'l11_q1'), 'b_shoes'],
      ['l12_q2', checkOf(12, 'l12_q2'), 'b_continue'],
      ['l12_q2', checkOf(12, 'l12_q2'), 'c_swap'],
    ];
    for (const [q, set, id] of six) {
      assert.equal(choiceOf(set, id).dangerous, true, `${q}.${id}`);
      assert.notEqual(set.correctId, id);
    }
  });

  it('G2-010: the capstone’s review list and its read-aloud label read `dangerous`, not only `critical`', () => {
    const c = code(`${GP}pages/CapstonePage.tsx`);
    assert.match(c, /const stop = item\.critical \|\| !!pick\?\.dangerous;/);
    assert.match(c, /\{stop \? <StopGlyph size=\{16\} \/> : null\}/);
    assert.match(c, /Your answer, not correct\.\$\{item\.critical \|\| c\.dangerous \? ' Stop work: a safety failure\.' : ''\}/);
    const tail = c.slice(c.indexOf('const stop = item.critical || !!pick?.dangerous;'));
    assert.match(tail, /styles\.reviewItem, stop && styles\.reviewCritical/);
    // Audit pass 2 again, G2-C-002: the WORDS "STOP-WORK" go only on the items that count as stop-work
    // decisions; the red tint and the stop symbol still follow `stop`.
    assert.match(tail, /\$\{item\.critical \? ' · STOP-WORK' : ''\}/);
    assert.doesNotMatch(tail, /\$\{stop \? ' · STOP-WORK' : ''\}/);
    assert.match(tail, /styles\.reviewLine, stop \? \{ color: '#ffd9d3' \}/);
    assert.equal((tail.slice(0, 1500).match(/item\.critical \?/g) ?? []).length, 1, 'only the head words read `critical` alone');
    assert.doesNotMatch(tail.slice(0, 1500), /item\.critical &&/, 'the review row still styles from `critical` alone');
    assert.equal(choiceOf(capItem('C15'), 'b_lift_grounds').dangerous, true);
    assert.equal(capItem('C15').critical, false);
  });
});

/* ── 3. the words ──────────────────────────────────────────────────────── */

describe('3. the words each finding asked for', () => {
  it('G2-002: the mismatch caption is true at every MISMATCH position, and the V+ title says the extra noise', () => {
    const c = stateOf(6, 'mismatch').caption;
    assert.equal(c, 'With a mismatch, V+ picks up a little more noise than V−, and that extra part does not cancel. Example: at MISMATCH 5 %, V+ = 0.5s + 1.05n and V− = −0.5s + n, so the output is s + 0.05n. RESIDUAL shows the share of the noise that is left.');
    assert.doesNotMatch(c, /^With a 5 % mismatch/);
    const s = code(`${GP}art/balanced/scene.tsx`);
    assert.match(s, /mismatchPct: number;/);
    assert.match(s, /const extra = !unbal && st\.mismatchPct > 0 \? ' \+ extra' : '';/);
    assert.match(s, /vp: PANEL_TITLES\[st\.source\]\.vp \+ extra/);
    assert.match(s, /vp: PANEL_TITLES_SHORT\[st\.source\]\.vp \+ extra/);
    assert.match(page(6), /mismatchPct: unbal \? 0 : mismatch,/);
  });

  it('G2-004 + G2-012 + G2-018 + G2-032: Lesson 4 says what its drawing shows', () => {
    assert.equal(stepOf(4, 'case_pe_missing').notice, 'A STOP WORK alert appears on the chassis, and no fault arrows run on PE: the fault current has no path back to the source.');
    assert.equal(tourOf(4, 't_alert'), 'In the PE MISSING case, a STOP WORK alert appears on the chassis.');
    gone(all(4), 'When a case is a hazard', 'L4');
    // G2-018
    has(lesson(4).interaction.intro, 'Four cases to compare: three of one grounded (Class I) device, and one of a double-insulated (Class II) device.', 'L4 intro');
    gone(all(4), 'Four read-only cases of the same kind of device', 'L4');
    const pe = stateOf(4, 'pe_missing').caption;
    has(pe, 'This device’s PE connection was already broken. Then damaged insulation lets L touch the metal chassis.', 'L4 PE MISSING');
    has(pe, 'so its exposed metal can stay live, and the breaker or fuse may never switch the power off.', 'L4 PE MISSING');
    gone(pe, 'before the same insulation fault', 'L4 PE MISSING');
    const eng = code(`${GP}engine/evaluateFaultScenario.ts`);
    has(eng, "'Exposed metal can stay live, and the breaker or fuse may never switch the power off.'", 'the engine note');
    gone(eng, 'nothing may disconnect', 'the engine note');
    // G2-032
    assert.equal(stepOf(4, 'case_fault_pe').notice, 'The fault arrows run through the chassis and along PE, back to the source.');
    assert.equal(stepOf(4, 'case_fault_pe').why, 'PE gives the fault current an easy path back to the source, not through the soil. That large current is what lets the breaker or fuse switch the power off.');
    has(all(4), 'back to the source (the supply that feeds the building)', 'L4');
    has(all(4), 'signal reference (the 0 V point the audio signal is measured from)', 'L4');
    has(all(4), 'a Class I (grounded) device', 'L4');
  });

  it('G2-032: the chassis word on the drawing and in the bezel come from one model value', () => {
    const r = (id: string) => FAULT.evaluateFaultScenario(id);
    const word = (id: string) => M4.chassisLive(r(id));
    assert.deepEqual(word('fault_pe'), { word: 'MAY BE LIVE', tint: '#ff8a3d' });
    assert.deepEqual(word('pe_missing'), { word: 'MAY STAY LIVE', tint: '#ff6b5e' });
    assert.equal(word('normal'), null);
    assert.equal(word('class2'), null);
    for (const id of ['fault_pe', 'pe_missing']) {
      const cell = M4.faultReadouts(r(id)).find((c: AnyRec) => c.k === 'CHASSIS');
      assert.equal(cell.v, M4.pictureFor(r(id)).chassisLive.word, id);
      assert.equal(cell.tint, M4.pictureFor(r(id)).chassisLive.tint, id);
    }
    const s = code(`${GP}art/faultPaths/scene.tsx`);
    assert.match(s, /`CHASSIS · \$\{p\.chassisLive\.word\}`/);
    assert.doesNotMatch(s, /CHASSIS · MAY BE LIVE/);
  });

  it('G2-005 + G2-040: Lesson 12’s NOTICE lines describe the open card and give no answer away', () => {
    assert.equal(stepOf(12, 'open_power_plan').notice, 'The card says the house tech is busy, your gear is labeled, and your cords look fine at a glance. It does not say which circuits you may use.');
    assert.equal(stepOf(12, 'open_report').notice, 'The card is about a short report after an incident, and it says the app never saves names or personal details.');
    gone(JSON.stringify(lesson(12).walkthrough), 'The report has six parts', 'L12 guide');
    has(choiceOf(checkOf(12, 'l12_q1'), 'c_people').why, 'Right. People come before the show at every stage of a job: before, during and after.', 'l12_q1');
    gone(all(12), 'Every other choice in this lab follows from this one', 'L12');
    // what the NOTICE quotes is on the cards
    has(JSON.stringify(cardOf(12, 'l12_card_preshow')), 'The house tech (the venue’s own sound technician) is busy.', 'the power-plan card');
    has(JSON.stringify(cardOf(12, 'l12_card_report')), 'names', 'the report card');
  });

  it('G2-011: capstone C03’s example leaves circuit A well inside its rating, and C04 follows from it', () => {
    const amps = { mixer: 1.2, stageBox: 0.5, speakers: 3.5 * 2, sub: 6, lighting: 4 };
    const total = Object.values(amps).reduce((a, b) => a + b, 0);
    assert.equal(Math.round(total * 10) / 10, 18.7);
    assert.equal(Math.round((total - amps.sub - amps.lighting) * 10) / 10, 8.7);
    const b = choiceOf(capItem('C03'), 'b_redistribute').text;
    has(b, 'move the subwoofer and the lighting to circuit B (A then carries 8.7 A) once the venue power lead confirms B is separate and has room for them', 'C03');
    assert.equal(capItem('C03').correctId, 'b_redistribute');
    has(capItem('C04').situation, 'With the subwoofer and the lighting now on circuit B, circuit B’s breaker trips', 'C04');
    gone(JSON.stringify(CAP.CAPSTONE), 'With the lighting now on circuit B', 'C04');
  });

  it('G2-014 + G2-038: Lesson 10 says what the spectrum shows, with one name for the clean program', () => {
    has(stateOf(10, 'hiss').caption, 'Spectrum: the hiss adds no peak of its own; it raises the level across the whole range. The peaks at 440 Hz and above are the music.', 'hiss');
    has(stateOf(10, 'crackle').caption, 'Spectrum: the pops add no peak of their own; they raise the level a little across the whole range. The peaks at 440 Hz and above are the music.', 'crackle');
    gone(all(10), 'no single peak;', 'L10');
    has(stateOf(10, 'clean').caption, 'Spectrum: no peak at 60 or 120 Hz (50 or 100 Hz). The music’s own notes sit at 440 Hz and above.', 'clean');
    gone(all(10), 'once the program stops', 'L10');
    has(stateOf(10, 'buzz').caption, 'a rough, edgy, steady sound.', 'buzz');
    has(stepOf(10, 'pick_buzz').notice, 'buzz is a rough, edgy sound.', 'the buzz step');
    assert.doesNotMatch(all(10), /edgy(, steady)? tone/);
    has(all(10), "Tap to play, tap again to stop. Nothing plays until you tap LISTEN.", 'the LISTEN note');
    gone(all(10), 'Muted by default', 'L10');
    has(all(10), 'Treat the peak as a clue', 'l10_q1');
    gone(all(10), 'Treat the peak as a lead', 'L10');
    has(lesson(10).purpose, 'This lesson pairs each sound with its picture', 'L10 purpose');
    gone(all(10), 'trains your ears and eyes', 'L10');
    assert.equal(tourOf(10, 't_listen'), 'A / B switches between A, the clean program (music) alone, and B, the same program with the chosen noise added. Tap LISTEN to play it. Nothing plays on its own.');
    assert.equal(walkStep(10, 'listen_b').doneLine, 'You compared A, the clean program, with B.');
    gone(JSON.stringify(GROUNDING_WALKS[10]), 'clean music', 'the Lesson 10 guide');
  });

  it('G2-015 + G2-037: Lesson 9’s reel card asks its question; the words about routes are true of the plan', () => {
    assert.deepEqual(cardOf(9, 'l09_card_reel').details, ['A power reel feeding a large amplifier rack is left mostly wound up.', 'Nearby, a spare audio cable sits in a neat coil.', 'Which of the two needs attention?']);
    has(lesson(9).points.join('\n'), 'Twisting the two signal wires together makes both pick up almost the same magnetic interference, so a balanced input can cancel it. A shield mainly blocks electric fields and radio.', 'L9 points');
    gone(all(9), 'Twisting and shielding help in different ways.', 'L9');
    has(all(9), 'Route C goes straight toward the mixer and crosses the lighting feeder once.', 'L9');
    gone(all(9), 'The only way to the mixer crosses the lighting feeder once.', 'L9');
    const g = guideText('l09_routing');
    has(g, 'LOWER RISK or HIGHER RISK, ESCALATE: NO ALLOWED ROUTE, or (the power reel) A HEAT ISSUE, NOT NOISE.', 'the Lesson 9 screen guide');
    gone(g, 'MODERATE RISK', 'the Lesson 9 screen guide');
  });

  it('G2-019 + G2-030: Lesson 2 explains the wavy sign and its small lines', () => {
    has(lesson(2).interaction.intro, 'On a label, the wavy sign ~ means AC.', 'L2 intro');
    assert.match(tourOf(2, 't_label'), /^Read every line on each card: /);
    gone(JSON.stringify(lesson(2).tour), 'both labels', 'the Lesson 2 tour');
    has(all(2), 'A 15 A breaker does not trip at 6 A, so the 5 A cord can overheat with nothing to switch the power off.', 'L2');
    gone(all(2), 'long before a 15 A breaker trips', 'L2');
    has(all(2), 'with 1 A to spare', 'L2');
    has(all(2), 'polarity (which contact of the plug is positive and which is negative)', 'L2');
    has(all(2), 'Below them,', 'L2');
    gone(all(2), 'Beside them,', 'L2');
    has(all(2), 'Right. Class I equipment depends on its protective earth, so it is never used without its ground pin, and no adapter is used to get around a missing pin.', 'L2');
    gone(all(2), 'Class I equipment depends on its protective earth. Class I equipment is never used', 'L2');
    assert.doesNotMatch(all(2), /headroom/i);
  });

  it('G2-031: Lesson 3 uses one word, "outlet"; both meters read NOT VERIFIED; the tour names the distribution unit', () => {
    assert.doesNotMatch(all(3), /\bsockets?\b/i);
    assert.doesNotMatch(guideText('l03_distribution'), /\bsockets?\b/i);
    has(guideText('l03_distribution'), 'An outlet is not a circuit', 'the Lesson 3 screen guide');
    assert.equal(tourOf(3, 't_drawing'), 'The drawing shows two separate circuits, A and B. Each one runs from its breaker through a rated feed to a strip or distribution unit, and each part has a rating in A (amperes).');
    has(all(3), 'No one has confirmed what else is on these circuits. Both meters show NOT VERIFIED instead of a total, because a total without every load would be a guess.', 'L3');
    gone(all(3), 'what else is on this circuit. The meter shows', 'L3');
    has(all(3), '(each is the wiring fed by one breaker)', 'L3');
    has(all(3), 'never plugged one into another (daisy-chained)', 'L3');
    has(stepOf(3, 'split_circuits').why, 'A second outlet on the same circuit would add none.', 'L3 guide');
  });

  it('G2-017: the 15 A STRIP option says what the strip does, whatever is on Circuit B', () => {
    const p = page(3);
    assert.match(p, /export const STRIP_15_BLURB = 'A strip rated 15 A on Circuit B\. The path is then a 15 A path, although the breaker is still 20 A\.';/);
    assert.match(p, /blurb: STRIP_15_BLURB/);
    assert.doesNotMatch(p, /blurb: STATE\.strip_limit\?\.caption/);
  });

  it('G2-023 + G2-033: Lesson 5 names the device it teaches, in one spelling, and check 1 no longer gives itself away', () => {
    has(JSON.stringify(cardOf(5, 'l05_match_overload')) + JSON.stringify(cardOf(5, 'l05_match_ln')), 'so a GFCI / RCD has no difference to react to.', 'L5 match cards');
    has(all(5), 'so a GFCI / RCD may not trip on a direct line-to-neutral short.', 'L5');
    gone(all(5), 'differential device', 'L5');
    assert.doesNotMatch(all(5), /GFCI\/RCD/);
    assert.doesNotMatch(guideText('l05_faults_protection'), /GFCI\/RCD/);
    has(all(5), 'trips when the difference is larger than the device’s set limit', 'L5');
    gone(all(5), 'under specified conditions', 'L5');
    const q = checkOf(5, 'l05_q1');
    assert.equal(q.prompt, 'A circuit’s breaker has never tripped. What does that tell you?');
    assert.equal(q.correctId, 'b_below_trip');
    assert.equal(choiceOf(q, 'a_cannot').text, 'The current on it was always harmless to people, because a breaker trips before a shock can ever happen');
    // owner 2026-12-25, "Approve all"
    assert.equal(choiceOf(q, 'b_below_trip').text, 'Only that the current stayed below the breaker’s trip point; a current far below that can still harm a person');
    assert.equal(choiceOf(q, 'c_instant').text, 'No fault of any kind has happened on that circuit, since every fault trips a breaker at once');
    has(guideText('l05_faults_protection'), 'On “Exposed conductors, still plugged in”, pick REMOVE:', 'the Lesson 5 screen guide');
    gone(guideText('l05_faults_protection'), 'Open “Exposed conductors, still plugged in”', 'the Lesson 5 screen guide');
  });

  it('G2-021 + G2-022 + G2-034: Lesson 6’s cable words', () => {
    has(all(6), 'A DI box does the conversion properly from an unbalanced output to a balanced input. From a balanced output to an unbalanced input, a converter built for that job (often a transformer) does it.', 'L6');
    gone(all(6), 'A DI box or a purpose-built interface does the conversion properly.', 'L6');
    // G2-022
    assert.equal(stateOf(6, 'job_monitors').label, 'Job 3: interface with balanced TRS outputs to powered monitors');
    has(stateOf(6, 'job_monitors').caption, 'Balanced TRS line cables: tip +, ring −, sleeve shield. Where both ends have XLR connectors, a balanced XLR cable does the same job.', 'Job 3');
    has(JSON.stringify(M6), 'BALANCED TRS LINE CABLES', 'the cable picker');
    assert.doesNotMatch(JSON.stringify(M6), /"BALANCED LINE CABLES"/);
    // G2-034
    assert.equal(stepOf(6, 'pick_guitar_cable').why, 'The DI box gives the guitar the high input impedance it needs, so its high frequencies are not dulled, and it turns the long cable run into a balanced line.');
    has(stateOf(6, 'unbalanced').caption, 'so in this model all of it reaches the input.', 'unbalanced');
    gone(all(6), 'so more of it reaches the input.', 'L6');
    has(JSON.stringify(DIFF), 'so noise arrives equally on both. With MISMATCH at 0 % it cancels. This is a balanced line.', 'the SOURCE blurb');
    gone(code(`${GP}engine/differentialSignal.ts`), 'so noise still arrives equally and cancels.', 'the SOURCE blurb');
    assert.match(page(6), / Pick again for \$\{STATE\[job\]\?\.label \?\? ''\}\./);
    has(all(6), 'TS (tip-sleeve)', 'L6');
  });

  it('G2-024 … G2-029: Lesson 1’s guide and captions', () => {
    const walk = JSON.stringify(GROUNDING_WALKS[1]);
    // G2-024
    has(code(`${GP}pages/groundingGuides.ts`), "restore: 'To see the loop drawing, tap VIEW and pick CIRCUIT.'", 'the Lesson 1 guide');
    gone(walk, 'card is about the loop drawing', 'the Lesson 1 guide');
    // G2-025
    assert.equal(tourOf(1, 't_circuit'), 'This drawing is one loop: a virtual battery, a switch, an ammeter (a meter that shows the current) and a resistor. When current flows, arrows move around the loop in its direction.');
    has(tourOf(1, 't_key'), 'the switch, the ammeter, the resistor, and four letters', 'the KEY card');
    // G2-026
    assert.equal(stepOf(1, 'close_switch').notice, 'Arrows now show on the loop, and the I readout no longer reads 0 A: current is flowing.');
    assert.equal(stepOf(1, 'open_switch').notice, 'The arrows are gone and I reads 0 A. V still reads 12.0 V: the battery’s voltage is still there.');
    // G2-027: the readout format is NOT changed; the guide quotes it character for character
    assert.equal(M1.fmtVolts(6), '6.0 V');
    assert.equal(M1.fmtVolts(12), '12.0 V');
    assert.equal(stepOf(1, 'set_6v').do, 'Tap VOLTS, then drag the slider to 6.0 V.');
    assert.equal(stepOf(1, 'set_12v').do, 'Drag the VOLTS slider to 12.0 V.');
    assert.equal(walkStep(1, 'set_6v').doneLine, 'You set VOLTS to 6.0 V.');
    assert.equal(walkStep(1, 'set_12v').doneLine, 'You set VOLTS to 12.0 V.');
    assert.doesNotMatch(walk, /VOLTS (to )?(6|12) V|slider to (6|12) V|reads 12 V/);
    assert.doesNotMatch(guideText('l01_electricity'), /VOLTS (to )?(6|12) V\b|Now 12 V\b/);
    // G2-028
    has(stepOf(1, 'view_ac_dc').why, 'on US power, and 50 in many other regions.', 'the AC / DC step');
    // G2-029
    assert.equal(stateOf(1, 'ex_12v_100').caption, '12 V ÷ 100 Ω = 0.12 A, and 12 V × 0.12 A = 1.44 W. Compared with 6 V across the same 100 Ω (0.06 A and 0.36 W), twice the voltage gives twice the current and four times the power.');
    assert.equal(stateOf(1, 'more_r').caption, '12 V ÷ 1000 Ω = 0.012 A (12 mA), and 12 V × 0.012 A = 0.144 W. Compared with 12 V across 100 Ω (0.12 A), the voltage is the same and the resistance is ten times as large. More resistance, less current.');
    has(all(1), 'It shows a warning, never a number.', 'L1');
    gone(all(1), 'never divides by zero', 'L1');
  });

  it('G2-035: Lesson 7 shows the working phantom view before the broken one, and the word "legacy" is gone', () => {
    const ids = lesson(7).walkthrough.map((s: AnyRec) => s.id);
    assert.deepEqual(ids, ['tap_a_standard', 'tap_b_one_end', 'tap_c_transformer', 'tap_phantom_powered', 'tap_phantom_pin1_open', 'read_key']);
    const s = stepOf(7, 'tap_phantom_powered');
    assert.equal(s.do, 'Tap PHANTOM and pick “Phantom · Mic powered”.');
    assert.equal(s.notice, '+48 V goes out on pins 2 and 3, and the DC arrows return on pin 1. PHANTOM reads POWERED.');
    assert.equal(s.why, 'Phantom power uses all three pins: two to send it and pin 1 to bring it back.');
    assert.deepEqual(s.target, { control: 'config', value: 'p_normal' });
    assert.equal(stateOf(7, 'p_normal').label, 'Phantom · Mic powered');
    const w = walkStep(7, 'tap_phantom_powered');
    assert.deepEqual(w.done, { state: 'config', eq: 'p_normal' });
    assert.equal(w.doneLine, 'You picked the phantom view with the mic powered.');
    assert.doesNotMatch(all(7), /legacy/i);
    assert.doesNotMatch(guideText('l07_shields_phantom'), /legacy/i);
    has(all(7), 'a documented exception for certain older line-level setups', 'L7');
    has(all(7), 'Each device that plugs into the wall shows its power cord with PE; the mic has no power cord.', 'L7');
  });

  it('G2-036: Lesson 8’s loop count, the radio step, the key word and the pin 1 line', () => {
    assert.equal(stepOf(8, 'tap_second_path').notice, 'A laptop on its charger adds a new loop through its USB cable. LOOP PATHS goes from NONE to 1, and the meter rises from NEGLIGIBLE to SOME HUM REMAINS.');
    assert.equal(stepOf(8, 'tap_radio').notice, 'The meter reads RADIO BUZZ, although the isolator is still in the signal cable.');
    has(stateOf(8, 's2_susceptible').caption, 'an older input design sends pin 1 through its audio circuit instead of straight to the chassis (the “pin 1 problem”), so shield current gets into the audio.', 'Susceptible system');
    gone(all(8), 'the pin 1 problem from Lesson 7', 'L8');
    has(all(8), 'Tap to turn the arrows along the loop path on or off.', 'the SHOW PATHS note');
    assert.match(page(8), /s2_susceptible: 'OLD INPUT'/);
    assert.doesNotMatch(page(8), /LEGACY/);
    has(guideText('l08_ground_loops'), 'pin 1 now runs into the speaker’s AUDIO CIRCUIT instead of straight to the chassis, so shield current gets in', 'the Lesson 8 screen guide');
    assert.doesNotMatch(guideText('l08_ground_loops'), /legacy/i);
  });

  it('G2-039: Lesson 11’s last box is quoted as drawn; nothing on the page is "scored"', () => {
    assert.equal(stepOf(11, 'read_last_box').notice, 'The last box reads VERIFY AND DOCUMENT.');
    assert.ok(TREE.LABELS.some((l: AnyRec) => l.text === 'VERIFY AND DOCUMENT'));
    has(lesson(11).purpose + guideText('l11_troubleshooting'), 'There is no timer. What matters is the order of your reasoning.', 'L11');
    gone(all(11) + guideText('l11_troubleshooting'), 'Speed never scores here', 'L11');
    has(all(11), 'Use a purpose-built signal isolator where it fits.', 'L11');
    gone(all(11), 'Use approved signal isolation', 'L11');
    has(all(11), 'the mic snake (the thick multi-channel cable from the stage to the mixer)', 'L11');
  });

  it('G2-041: the capstone calls the adapter that removes the ground pin a "cheater", never a ground-lift adapter', () => {
    const t = JSON.stringify(CAP.CAPSTONE);
    assert.doesNotMatch(t, /ground-lift adapter/i);
    has(choiceOf(capItem('C01'), 'd_lift_buzz').text, 'Use a “cheater” adapter (one that leaves out the ground pin) on the mixer’s power cord to stop the buzz, then carry on with the take.', 'C01');
    has(choiceOf(capItem('C01'), 'd_lift_buzz').why, 'A cheater adapter removes the protective earth', 'C01');
    has(choiceOf(capItem('C15'), 'b_lift_grounds').text, 'Use cheater adapters (adapters that leave out the ground pin) on the amps to break the loop before it causes hum', 'C15');
    has(capItem('C01').rationale, 'so the session stops, and audio diagnosis waits until a qualified person has checked the gear.', 'C01');
    gone(t, 'audio diagnosis never continues', 'the capstone');
    has(t, 'so the guitar sounds thin and dull', 'the capstone');
    gone(t, 'so tone suffers', 'the capstone');
  });
});

/* ── 4. the pages and drawings ─────────────────────────────────────────── */

describe('4. the pages and drawings', () => {
  it('G2-013: with Clean program picked, nothing on Lesson 10 is called noisy', () => {
    const p = page(10);
    assert.match(p, /const noNoise = sound === 'clean';/);
    has(p, "'B · NO NOISE'", 'the bezel');
    has(p, "'B NO NOISE'", 'the A / B key');
    has(p, 'Showing B, the program with no noise picked', 'the read-aloud label');
    const s = code(`${GP}art/humScope/scene.tsx`);
    assert.match(s, /export const WAVE_TITLE_NO_NOISE = 'WAVEFORM · B: PROGRAM, NO NOISE PICKED';/);
    assert.match(s, /st\.sound === 'clean' \? WAVE_TITLE_NO_NOISE/);
    has(s, 'B, the program with no noise picked', 'the drawing’s summary');
  });

  it('G2-015 + G2-016: only route cards are headed THE ROUTE; the reel card’s footer has no noise reasons', () => {
    const p = page(9);
    assert.match(p, /export const detailsHeadFor = \(cardId: string \| undefined\): string => \(cardId && !ROUTES\.some\(\(r\) => r\.cardId === cardId\) \? 'THE SITUATION' : 'THE ROUTE'\);/);
    assert.equal((p.match(/detailsHead=\{detailsHeadFor\(/g) ?? []).length, 2, 'both places a card opens');
    assert.doesNotMatch(p, /detailsHead=\{DETAILS_HEAD\}/);
    assert.match(p, /\{\(card\.id === 'l09_card_reel' \? \[\] : res\.reasons\)\.map\(/);
    assert.match(p, /res\.notes/);
    // the four route cards are the ones the plan's routes open
    const routeCards = (PLAN.ROUTES as AnyRec[]).map((r) => r.cardId).sort();
    assert.deepEqual(routeCards, ['l09_card_crossing', 'l09_card_parallel', 'l09_card_separate', 'l09_card_transformer']);
    for (const id of ['l09_card_reel', 'l09_card_no_route', 'l09_card_balance']) assert.ok(!routeCards.includes(id), id);
  });

  it('G2-037: the risk word is held on one line (never below 9 pt), and the hint names every touch spot', () => {
    const s = code(`${GP}art/stagePlan/scene.tsx`);
    assert.match(s, /import \{ fitValue \} from '\.\.\/\.\.\/\.\.\/\.\.\/\.\.\/theme\/legibility';/);
    assert.match(s, /<Text allowFontScaling=\{false\} \{\.\.\.\(risk \? fitValue\(figFont\(11, k\)\) : null\)\}/);
    assert.match(page(9), /export const PLAN_HINT = 'Tap a route letter, the DI, the power tray or the reel\.';/);
    assert.doesNotMatch(page(9), /'Tap a route letter to open its card\.'/);
  });

  it('G2-029: SHORT (DEMO) never writes SWITCH or VIEW, so both are as they were when it ends', () => {
    const p = page(1);
    assert.match(p, /const closed = short \|\| sw === 'closed';/);
    assert.match(p, /const shownView: ViewId = short \? 'circuit' : view;/);
    assert.match(p, /const toggleShort = \(\) => setShort\(\(on\) => !on\);/);
    assert.match(p, /view: shownView,/);
    // Owner answer B7 (2026-12-15): the SWITCH key and the VIEW key show the student's OWN values while the demo
    // is on (they used to show the demo's CLOSED and CIRCUIT); the drawing still shows the demo's.
    assert.match(p, /selectedId: sw,/);
    assert.doesNotMatch(p, /selectedId: closed \? 'closed' : 'open'/);
    // the only writers of SWITCH and VIEW are the learner's own picks (and the guide's setters)
    const toggle = p.slice(p.indexOf('const toggleShort'), p.indexOf('const stageState'));
    assert.doesNotMatch(toggle, /setSw\(|setView\(/);
  });

  it('G2-033: the normal circuit draws no current arrow on PE', () => {
    const s = code(`${GP}art/protection/scene.tsx`);
    const heads = [...s.matchAll(/arrowHead\(([^)]*)\)/g)].map((m) => m[1]);
    for (const h of heads) assert.doesNotMatch(h, /\bPE\b|\.pe\b/i, `an arrow head on PE: ${h}`);
  });

  it('G2-039: the hazard box is wider than its longest line on a 360 pt phone; its arrows and neighbours are untouched', () => {
    const { hazard, stop, evidence } = TREE.NODES;
    assert.deepEqual(hazard, { x: 92, y: 8, w: 176, h: 50 });
    // 152.5 pt is the longest line at the 9 pt floor; the box is drawn 176 × 326/360 = 159.4 pt wide at 360 pt.
    assert.ok((hazard.w * 326) / 360 > 152.5 + 4);
    assert.ok(hazard.x >= 0 && hazard.x + hazard.w <= TREE.BOX.w);
    // both arrows still leave the bottom edge, inside the box
    for (const id of ['stop', 'noHazard'] as const) {
      const m = /^M(\d+) (\d+) /.exec(TREE.ARROWS[id].d)!;
      assert.ok(Number(m[1]) > hazard.x + 6 && Number(m[1]) < hazard.x + hazard.w - 6, `${id} leaves inside the box`);
      assert.equal(Number(m[2]), hazard.y + hazard.h, `${id} leaves the bottom edge`);
    }
    // no neighbour is under it, and the two arrow labels beside the arrows start below it
    assert.ok(stop.y > hazard.y + hazard.h && evidence.y > hazard.y + hazard.h);
    for (const t of ['hazard found', 'no hazard']) assert.ok(TREE.LABELS.find((l: AnyRec) => l.text === t).y >= hazard.y + hazard.h);
    // its own text is centred in it
    for (const l of TREE.LABELS.filter((l: AnyRec) => l.y < hazard.y + hazard.h && l.align === 'center')) assert.equal(l.x, hazard.x + hazard.w / 2);
  });

  it('G2-042: LISTEN never stays on with nothing playing; a stop takes the "could not play" line down', () => {
    const h = code(`${GP}audio/humPlayer.ts`);
    const stop = h.slice(h.indexOf('const stop = useCallback'), h.indexOf('const play = useCallback'));
    assert.match(stop, /setPending\(false\);\s*setPlaying\(false\);\s*setDeclined\(false\);\s*setFailed\(false\);/);
    assert.match(h, /if \(!current\(\)\) \{\s*if \(aliveRef\.current && t === tokRef\.current\) setPending\(false\);\s*return false;\s*\}\s*setPending\(false\);/);
  });

  it('G2-043: pin 3’s number is the colour of pin 3’s conductor', () => {
    const s = code(`${GP}art/shields/scene.tsx`);
    assert.match(s, /letter: '3', letterColor: PAIR\.p3/);
    assert.doesNotMatch(s, /letter: '3', letterColor: PAIR\.p2/);
    assert.match(s, /color=\{n === 1 \? INK\.print : n === 3 \? PAIR\.p3 : PAIR\.p2\}/);
    assert.match(s, /color=\{n === 1 \? INK\.shield : n === 3 \? PAIR\.p3 : PAIR\.p2\}/);
    assert.match(s, /color=\{n === 3 \? PAIR\.p3 : PAIR\.p2\} strokeWidth=\{1\.2\}/);
  });

  it('G2-044: the stale header, the dead props and the crossed label', () => {
    const head = read(`${GP}GroundingElectricalLabScreen.tsx`).slice(0, 900);
    assert.doesNotMatch(head, /PHASE 4 PILOT|Lesson 1 only/);
    assert.match(head, /Lessons 1 to\s+\*?\s*12 and the capstone/);
    assert.doesNotMatch(code(`${GP}art/shields/scene.tsx`), /letter: '', letterColor: INK\.blue/);
    const label = (PLAN.LABELS as AnyRec[]).find((l) => l.text === 'LIGHTING FEEDER')!;
    assert.equal(label.y, 137);
  });

  it('G2-045: no lesson page imports a name it never uses', () => {
    const NAMES = ['GROUNDING_SCREEN_GUIDES', 'GROUNDING_SCREEN_GUIDES_A', 'GROUNDING_SCREEN_GUIDES_B', 'GROUNDING_SCREEN_GUIDES_C', 'TOUR_TITLES_C', 'cardLessonWalk', ...Array.from({ length: 12 }, (_, i) => `lesson${String(i + 1).padStart(2, '0')}Walk`)];
    for (let n = 1; n <= 12; n++) {
      const p = page(n);
      for (const name of NAMES) {
        const uses = (p.match(new RegExp(`\\b${name}\\b`, 'g')) ?? []).length;
        // `from './lesson07Walk'` is a module path, not the function of that name
        const paths = (p.match(new RegExp(`from '\\./${name}'`, 'g')) ?? []).length;
        assert.notEqual(uses - paths, 1, `Lesson ${n}: ${name} is imported and never used`);
      }
    }
  });
});
