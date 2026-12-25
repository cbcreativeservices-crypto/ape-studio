/**
 * Grounding & Electrical Fundamentals — the audit pass of 2026-12-14, pinned
 * (PASS1_GROUNDING_TEXT: findings G-T-…, PASS1_GROUNDING_CODE: G-C-…). One
 * receipt per finding that had no pin of its own.
 *
 * What is NOT read here: the `tour` and `walkthrough` arrays of the lesson
 * files (another pass owns their words). Every text receipt reads a lesson
 * with those two arrays taken out.
 *
 *   1. the words: each rewritten line says what the finding asked for, and the
 *      old wording is gone;
 *   2. symbols and names: no arrow and no bare "not equal" sign in a guide, a
 *      cable label or a readout; the venue's power lead is explained once, at
 *      its first use; the three ground-defeating wrong answers carry the
 *      stop-work mark;
 *   3. Lesson 1's KEY names the ammeter the drawing shows;
 *   4. Lesson 3 (G-C-001): CIRCUIT only chooses where a tap puts a card;
 *   5. the code fixes: the hum player (G-C-004, -005, -006), the what's-left
 *      line of the capstone (G-C-007), the cable picker's walk value
 *      (G-C-009), a figure label's box (G-C-010).
 *
 * wording updated 2026-12-24, text audit
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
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
const M1 = await import(`${G}art/circuit/model.ts`);
const GEO1 = await import(`${G}art/circuit/geometry.ts`);
const M3 = await import(`${G}art/distribution/model.ts`);
const DIST = await import(`${G}engine/evaluateDistribution.ts`);
const M4 = await import(`${G}art/faultPaths/model.ts`);
const FAULT = await import(`${G}engine/evaluateFaultScenario.ts`);
const M6 = await import(`${G}art/balanced/model.ts`);
const EX = await import(`${G}audio/humExamples.ts`);
const HUM = await import(`${G}engine/hum.ts`);
const CAPENG = await import(`${G}engine/evaluateCapstone.ts`);

/** A lesson's learner text WITHOUT its tour and walkthrough. */
const body = (n: number): string => {
  const { tour: _t, walkthrough: _w, ...rest } = LESSONS[n - 1];
  return JSON.stringify(rest);
};
const points = (n: number): string => LESSONS[n - 1].points.join('\n');
const stateOf = (n: number, id: string): AnyRec => LESSONS[n - 1].interaction.states.find((s: AnyRec) => s.id === id);
const CAPTEXT = JSON.stringify([CAP.CAPSTONE_INTRO, CAP.CAPSTONE]);
const guideText = (id: string): string => JSON.stringify(GUIDES[id]);

/** [finding, the text it is read from, what it must say, what it must no longer say]. */
type Pin = [id: string, text: () => string, has: string[], gone?: (string | RegExp)[]];

const PINS: Pin[] = [
  // Lesson 1
  ['G-T-001', () => points(1), ['goes through 60 complete cycles every second (60 Hz)', 'reverses direction twice in each cycle', '50 cycles every second (50 Hz)'], [/60 times/, /50 times/]],
  ['G-T-004 caption', () => LESSONS[0].figure.caption, ['A virtual battery, a switch, an ammeter and a resistor in one loop']],
  ['G-T-007', () => body(1), ['skin condition and moisture. How much harm it does also depends on how long it flows.'], ['moisture and time']],
  ['G-T-008', () => guideText('l01_electricity'), ['a knife switch (a blade that opens or closes the loop)', 'an ammeter (a meter that shows the current)']],
  ['G-T-009', () => guideText('l01_electricity'), ['Setting VIEW to AC / DC shows two traces across the same 50 milliseconds'], ['→', 'time base']],
  // Lesson 2
  ['G-T-010', () => points(2), ['A regulated supply holds its voltage steady (a constant-voltage supply). Its current rating is the most current it can deliver']],
  ['G-T-011', () => body(2), ['three-to-two-prong adapter (a “cheater” adapter that leaves out the ground pin)', 'Use the cheater adapter from the road case;'], ['two-to-three-prong', 'so it fits any outlet']],
  ['G-T-012', () => body(2), ['using the amplifier without it, with or without an adapter, leaves a fault free to make the metal case live'], ['adapting it away']],
  ['G-T-013', () => body(2), ['so it is never used without its ground pin, and no adapter is used to get around a missing pin.'], ['adapted around']],
  ['G-T-014', () => LESSONS[1].details.map((d: AnyRec) => d.title).join('\n'), ['Unplugging while current is flowing'], ['break a load']],
  // Lesson 3
  ['G-T-020', () => points(3), ['a speaker’s peak watt figure cannot be turned into the current it draws from the wall'], ['never equal AC input current']],
  ['G-T-021', () => points(3), ['the power factor, a number from 0 to 1 that depends on the equipment', 'That is why the maker’s current figure and its start-up information come first.'], ['or the assumption is stated', '(rms)']],
  ['G-T-022', () => points(3), ['printed on each device’s rating label (its nameplate), in amps']],
  ['G-T-024', () => points(3), ['power distribution is never put together from whatever cords and strips are at hand'], ['never improvised']],
  // Lesson 4
  ['G-T-030', () => body(4), ['Until the supply disconnects, the grounded metal can still carry a dangerous voltage.'], [/touch-safe/i]],
  ['G-T-031', () => points(4), ['a small leakage current: a tiny current that seeps through equipment filters and insulation']],
  ['G-T-032', () => body(4), ['is not, on its own, a path that lets a large fault current flow', 'The path that lets a large fault current flow quickly is the protective conductor network'], ['low-impedance']],
  ['G-T-033', () => body(4), ['the breaker or fuse may never switch the power off'], ['nothing may disconnect']],
  ['G-T-034', () => points(4), ['It is never touched, and it is never used in place of a ground.'], ['borrow']],
  ['G-T-035', () => GUIDES.l04_grounding_paths.changes.join('\n'), ['damaged insulation (drawn as a cross) lets L touch the chassis'], ['×']],
  // Lesson 5
  ['G-T-041', () => points(5), ['GFCI (ground-fault circuit interrupter, the US name)', 'RCD (residual-current device, the name in many other regions)']],
  ['G-T-042', () => points(5), ['Some devices combine a breaker and a GFCI or RCD in one unit.'], ['Combined devices exist']],
  ['G-T-043', () => `${LESSONS[4].figure.key.join('\n')}\n${guideText('l05_faults_protection')}`, ['GFCI / RCD — current imbalance (current out not equal to current back)', 'A GFCI / RCD watches for a difference between the current going out and the current coming back.'], ['≠']],
  ['G-T-044', () => `${body(5)}\n${guideText('l05_faults_protection')}`, ['The current going out on line still equals the current coming back on neutral, so a GFCI / RCD may not trip', 'read why the current going out on line still equals the current coming back on neutral'], ['Out and back are', 'out and back stay equal']],
  ['G-T-046', () => body(5), ['KEEP: no damage found, so it stays in use'], ['fit to use']],
  ['G-T-047', () => points(5), ['(or between two line conductors, on systems that have more than one)'], ['or between lines']],
  // Lesson 6
  ['G-T-050 caption', () => stateOf(6, 'imp_balanced').caption, ['so with MISMATCH at 0 % noise arrives equally on both legs and the output is s alone.'], ['the output is still s']],
  ['G-T-050 guide', () => GUIDES.l06_balanced.changes.join('\n'), ['yet the noise cancels exactly as well as it does on DIFFERENTIAL'], ['the noise still cancels']],
  ['G-T-051', () => points(6), ['whose impedances to the reference (the shared 0 V point) are matched', 'listens to the difference between the two conductors and rejects whatever they share']],
  ['G-T-052', () => points(6), ['(a floating output)', '(a bridged output)', 'unless the maker’s manual explicitly allows it'], ['float or are bridged']],
  ['G-T-053', () => body(6), ['TRS plugs carry balanced line signals, insert send-and-return signals and headphone signals.'], ['instrument-insert']],
  ['G-T-054', () => stateOf(6, 'job_guitar').caption, ['The DI gives the passive guitar (one with no battery-powered electronics) the high input impedance it needs, so the guitar’s high frequencies are not dulled'], ['suits the guitar']],
  ['G-T-055', () => LESSONS[5].figure.caption, ['V+ carries half the signal plus noise picked up along the cable'], ['induced']],
  // Lesson 7
  ['G-T-060', () => points(7), ['Phantom power is DC power that a mixer sends up the mic cable to run a condenser mic. It puts about +48 V (called nominal 48 V) on pins 2 and 3']],
  ['G-T-061', () => body(7), ['It breaks the conductive path that the signal cable adds between the two devices, while each device keeps its protective earth.'], ['signal-side loop path']],
  ['G-T-062', () => stateOf(7, 'p_open_pin1').caption, ['a known-good cable, with phantom switched off and on again in the order the mic’s manual gives'], ['procedure']],
  ['G-T-064', () => LESSONS[6].takeaway, ['A one-end shield is a labeled exception for certain older line-level setups, not a fix to reach for.'], ['Exceptions are labeled and limited']],
  ['G-T-066', () => GUIDES.l07_shields_phantom.control.join('\n'), ['SETUP and PHANTOM each open their choices'], ['Each key opens']],
  // Lesson 8
  ['G-T-071', () => stateOf(8, 's2_susceptible').caption, ['and its harmonics, which are copies of the hum at 2, 3, 4 and more times that frequency']],
  ['G-T-072', () => stateOf(8, 's1_healthy').caption, ['but the balanced input rejects the noise that the loop current could cause'], ['rejects it']],
  ['G-T-073', () => body(8), ['A cheater plug, an adapter that leaves out the ground pin, is never acceptable, because it removes protective earth.']],
  ['G-T-074', () => body(8), ['with a larger voltage difference between its ground and the other device’s ground'], ['with a larger difference.']],
  ['G-T-075', () => points(8), ['Balanced connections lower the risk, but they do not remove it.'], ['magic']],
  ['G-T-076', () => stateOf(8, 's2_susceptible').caption, ['an older input design sends pin 1 through its audio circuit instead of straight to the chassis (the “pin 1 problem”), so shield current gets into the audio'], ['legacy']],
  // Lesson 9
  ['G-T-080', () => points(9), ['those fields can leak into nearby audio cables (this is called coupling)', '(capacitive coupling)', '(inductive coupling)']],
  ['G-T-081', () => points(9), ['together with power in an enclosed wiring channel (a raceway) or an open cable tray']],
  ['G-T-082', () => points(9), ['Against magnetic pickup, distance and twisting do more than a shield.'], ['do more there']],
  ['G-T-083', () => LESSONS[8].takeaway, ['Choose a route that keeps interference out of the signal and keeps cables out of people’s way'], ['electrical integrity']],
  ['G-T-085', () => GUIDES.l09_routing.seeing.join('\n'), ['The guitar’s unbalanced cable goes to a DI'], ['unbalanced lead']],
  // Lesson 10
  ['G-T-090', () => stateOf(10, 'crackle').caption, ['Spectrum: the pops add no peak of their own; they raise the level a little across the whole range.'], ['fall back']],
  ['G-T-091', () => points(10), ['Ripple is leftover hum from a power supply that turns AC into DC. It often sits at twice the power-line frequency: 120 Hz (100 Hz).'], ['rectification']],
  ['G-T-092', () => points(10), ['Buzz is hum plus many harmonics (copies of the hum at 2, 3, 4 and more times its frequency)', 'at one narrow frequency'], ['higher and narrower', /\btones?\b/]],
  ['G-T-093', () => points(10), ['Steady noise stays when the music (the program) stops.', 'not from the power'], ['is part of the program']],
  ['G-T-094', () => body(10), ['How the gain is set, or the gear’s own background noise (its noise floor)', 'comes from how the gain is set along the chain'], ['Gain structure', 'gain staging', 'inherent']],
  ['G-T-096', () => `${body(10)}\n${body(11)}`, ['If it gets unusually loud or hot, or gives off a smell,', 'if it gets louder or hot, or gives off a smell'], [/hot or smells/]],
  ['G-T-097', () => stateOf(10, 'rf').caption, ['This is the sound the radio bursts leave in the audio, not the radio signal itself.'], ['artifact']],
  ['G-T-098', () => GUIDES.l10_hum_buzz.seeing.join('\n'), ['(LINEAR, an even scale)', '(LOG, a stretched scale where every octave takes the same width)']],
  // Lesson 11
  ['G-T-100', () => points(11), ['Never connect or disconnect speaker cables while the amplifier is on'], ['hot-plug']],
  ['G-T-101', () => points(11), ['whether each wire connects end to end (continuity), and whether each pin reaches the right pin at the other end'], ['pin map']],
  ['G-T-102', () => body(11), ['Turn the buzz down with EQ on the mic channels and move on', 'EQ hides part of the symptom'], ['Cut the buzz', 'EQ masks']],
  ['G-T-104', () => body(11), ['a purpose-built isolator matched to the signal is a sensible next step'], ['approved isolator']],
  ['G-T-106', () => points(11), ['keep only the parts of the signal chain that you need in order to hear the problem, unmute and listen to the symptom'], ['simplify the signal chain']],
  // Lesson 12
  ['G-T-110', () => points(12), ['Unplug by gripping the plug, never by pulling the cord.', 'while current flows through it (under load)'], ['when that is appropriate']],
  ['G-T-111', () => body(12), ['Switching everything off at once ignores the maker’s order'], ['speakers that are still on']],
  ['G-T-112', () => body(12), ['Stop using it, keep hands off the cord, have the person responsible switch its power off, then get it taken out of service and replaced']],
  ['G-T-113', () => body(12), ['listed (tested and marked by a recognized testing lab) or approved for your location']],
  ['G-T-114', () => points(12), ['Never use gear whose grounding has been modified.'], ['No modified grounding']],
  ['G-T-115', () => body(12), ['and first aid follows once responders confirm the power is off'], ['responders confirm it']],
  ['G-T-116', () => GUIDES.l12_safe_operation.intro.learning, ['without becoming part of the current path'], ['part of it,']],
  // Capstone
  ['G-T-120', () => CAPTEXT, ['The tester shows pin 1 as open: pin 1 does not connect from one end of that XLR cable to the other.'], ['pin 1 shows open']],
  ['G-T-121', () => CAPTEXT, ['at a small overload a breaker can take many minutes to trip while that heat builds'], ['before any trip']],
  ['G-T-122', () => CAPTEXT, ['to stop the buzz'], ['kill the buzz']],
  ['G-T-123', () => CAPTEXT, ['Just turn 60 Hz down with an EQ', 'Turning one frequency down with EQ hides it'], ['just cut 60 Hz', 'An EQ cut']],
  ['G-T-124', () => CAPTEXT, ['crossings reduce coupling'], ['crossings cut coupling']],
  ['G-T-125', () => CAPTEXT, ['sends current back into a problem'], ['forces current']],
  ['G-T-126', () => CAPTEXT, ['a condenser that needs phantom power (the P48 switch, which sends a nominal +48 V)'], ['needs P48 phantom power']],
  ['G-T-127', () => CAPTEXT, ['(an example rating)'], ['illustrative']],
  ['G-T-128', () => CAPTEXT, ['so each device can take the shield to its chassis where the cable enters, and the shielding works well'], ['chassis termination']],
  ['G-T-129', () => CAPTEXT, ['its round ground pin broken off', 'The ground pin is the fault path.'], ['grounding pin']],
];

describe('1. the words each finding asked for', () => {
  for (const [id, text, has, gone = []] of PINS) {
    it(id, () => {
      const t = text();
      for (const s of has) assert.ok(t.includes(s), `${id}: missing “${s}”`);
      for (const g of gone) {
        if (typeof g === 'string') assert.ok(!t.includes(g), `${id}: still says “${g}”`);
        else assert.doesNotMatch(t, g, `${id}: still matches ${g}`);
      }
    });
  }
});

describe('2. symbols, names and the stop-work mark', () => {
  it('G-T-009 / -035 / -043 / -056: no arrow and no "not equal" sign in any guide', () => {
    for (const id of Object.keys(GUIDES)) assert.doesNotMatch(guideText(id), /[→←≠]/, id);
  });
  it('G-T-056: the cable labels are words (and TRY THIS quotes the label)', () => {
    for (const c of M6.CABLES as { label: string }[]) assert.doesNotMatch(c.label, /[→←]/, c.label);
    const label = (M6.CABLES as { id: string; label: string }[]).find((c) => c.id === 'inst_di_xlr')?.label;
    assert.equal(label, 'INSTRUMENT CABLE, THEN DI, THEN XLR');
    assert.ok(GUIDES.l06_balanced.tryThis.join('\n').includes(label));
  });
  it('G-T-141: the LOAD PATH readout is words, short enough for its cell, in every case', () => {
    for (const c of FAULT.FAULT_CASES) {
      const r = M4.faultReadouts(FAULT.evaluateFaultScenario(c)).find((x: { k: string }) => x.k === 'LOAD PATH');
      assert.equal(r.v, 'L, THEN N');
      assert.doesNotMatch(`${r.v} ${r.sub ?? ''}`, /[→←]/);
      // The bezel shrinks a value to 9 pt before it would crop it: a flex-1
      // cell of four on a 375 pt phone holds about 11 such characters.
      assert.ok(r.v.length <= 11, `${r.v.length} characters`);
      assert.match(r.vA11y, /out on L, through the load, back on N/);
    }
  });
  it('G-T-140: "Below the lesson text", never "Under the reading"', () => {
    let n = 0;
    for (const id of Object.keys(GUIDES)) {
      const t = guideText(id);
      assert.ok(!t.includes('Under the reading'), id);
      if (t.includes('Below the lesson text: three QUICK CHECKS, then NEXT at the end of the page.')) n++;
    }
    assert.equal(n, 7, 'the seven rack pages (Lessons 1, 3, 4, 6, 7, 8, 10)');
  });
  it('G-T-023: the venue’s power lead is explained once, at its first use, in Lessons 3 and 12 and in the capstone', () => {
    const GLOSS = /^ \(the person in charge of the venue[’']s electrical power\)/;
    for (const [name, t] of [['lesson 3', body(3)], ['lesson 12', body(12)], ['capstone', CAPTEXT]] as const) {
      const first = t.indexOf('power lead');
      assert.ok(first >= 0, `${name}: never says "power lead"`);
      assert.match(t.slice(first + 'power lead'.length), GLOSS, `${name}: the first use carries the gloss`);
      assert.equal(t.split('the person in charge of the venue').length - 1, 1, `${name}: the gloss once`);
    }
  });
  it('G-T-063 / -130: the three ground-defeating wrong answers carry the stop-work mark, and no right answer does', () => {
    const q7 = LESSONS[6].checks.find((q: AnyRec) => q.id === 'l07_q2').choices.find((c: AnyRec) => c.id === 'b_adapter');
    const c11 = LESSONS[10].interaction.cards.find((c: AnyRec) => c.id === 'l11_card_usb').choices.find((c: AnyRec) => c.id === 'c_adapter');
    const c15 = (CAP.CAPSTONE as AnyRec[]).find((i) => i.id === 'C15').choices.find((c: AnyRec) => c.id === 'b_lift_grounds');
    for (const [name, c] of [['l07_q2.b_adapter', q7], ['l11_card_usb.c_adapter', c11], ['C15.b_lift_grounds', c15]] as const) assert.equal(c.dangerous, true, name);
    const sets: AnyRec[] = [...(CAP.CAPSTONE as AnyRec[])];
    for (const l of LESSONS) {
      sets.push(...l.checks);
      if (l.interaction.kind === 'cards') sets.push(...l.interaction.cards);
    }
    for (const s of sets) for (const c of s.choices) if (c.dangerous) assert.notEqual(c.id, s.correctId, `${s.id}: a right answer marked dangerous`);
    // The two renderers that draw the mark still read it.
    assert.match(code(`${GP}pages/DecisionCards.tsx`), /const stop = !isRightChoice && !c\.cautious && \(critical \|\| !!c\.dangerous\);/);
    assert.match(code(`${GP}pages/CapstonePage.tsx`), /item\.critical \|\| c\.dangerous \? 'stop' : 'wrong'/);
  });
});

describe('3. G-T-004: Lesson 1’s KEY names the ammeter the drawing shows', () => {
  const key: string[] = LESSONS[0].figure.key;
  it('the ammeter line follows the switch, and is no longer than the longest line before it', () => {
    const i = key.indexOf('Ammeter (shows the current)');
    assert.equal(i, key.indexOf('Switch (open / closed)') + 1);
    // Two columns on a phone, one line each (fitValue): 27 characters fitted before.
    assert.ok(key[i].length <= 'Battery (virtual DC source)'.length);
  });
  it('the drawing has that part, the key draws it with the meter symbol, and I is a letter like V, R and P', () => {
    assert.ok((M1.PARTS as { id: string }[]).some((p) => p.id === 'ammeter'));
    assert.equal(M1.KEY_SYMBOLS.length, key.length);
    assert.equal(GEO1.KEY_ITEMS, key.length);
    const at = (line: string) => M1.KEY_SYMBOLS[key.indexOf(line)].symbol;
    assert.equal(at('Ammeter (shows the current)'), 'meter');
    assert.equal(at('I — current (amperes)'), 'letterI');
    assert.equal(at('V — voltage (volts)'), 'letterV');
    assert.equal((M1.KEY_SYMBOLS as { symbol: string }[]).filter((s) => s.symbol === 'meter').length, 1, 'one line per symbol');
    assert.match(code(`${GP}art/circuit/scene.tsx`), /sym\.symbol === 'letterI' \? 'I'/);
  });
  it('the key keeps its height: six rows in two columns, four rows in three', () => {
    assert.equal(Math.ceil(key.length / 2), 6);
    assert.equal(Math.ceil(key.length / 3), 4);
  });
});

describe('4. G-C-001: CIRCUIT only chooses where a tap puts a card', () => {
  const state = (p: AnyRec) => DIST.lesson03StateId({ placements: p.placements, stripB: '20', upstream: 'verified' });
  const firstFour = () => {
    let p = M3.START.placing;
    for (const id of DIST.L03_FIRST_FOUR) p = M3.tapCard(p, id);
    return p;
  };
  it('first four on A, pick B, tap SUBWOOFER and LIGHTING → split; picking B alone moves nothing', () => {
    let p = firstFour();
    assert.equal(state(p), 'first_four');
    const before = { ...p.placements };
    p = M3.pickCircuit(p, 'B');
    assert.deepEqual(p.placements, before, 'picking B moved a card');
    assert.equal(p.circuit, 'B');
    assert.equal(p.selected, 'speaker_2', 'the selection stays');
    assert.equal(state(p), 'first_four');
    p = M3.tapCard(p, 'sub');
    p = M3.tapCard(p, 'lighting');
    assert.equal(state(p), 'split');
    assert.deepEqual({ sub: p.placements.sub, lighting: p.placements.lighting, speaker_2: p.placements.speaker_2 }, { sub: 'B', lighting: 'B', speaker_2: 'A' });
  });
  it('a pick never changes the placements, whatever is placed or selected', () => {
    let p = M3.START.placing;
    for (const e of DIST.L03_EQUIPMENT as { id: string }[]) {
      p = M3.tapCard(p, e.id);
      for (const c of ['B', 'A', 'B', 'A'] as const) {
        const q = M3.pickCircuit(p, c);
        assert.deepEqual(q.placements, p.placements);
        assert.equal(q.selected, p.selected);
        assert.equal(q.circuit, c);
      }
    }
  });
  it('tapping a placed card puts it on the CIRCUIT key’s circuit and selects it', () => {
    let p = firstFour();
    p = M3.pickCircuit(p, 'B');
    p = M3.tapCard(p, 'mixer');
    assert.equal(p.placements.mixer, 'B');
    assert.equal(p.selected, 'mixer');
    p = M3.pickCircuit(p, 'A');
    assert.equal(p.placements.mixer, 'B');
    p = M3.tapCard(p, 'mixer');
    assert.equal(p.placements.mixer, 'A');
  });
  it('the words say the rule: the control notes, the guide, the page', () => {
    const ctl = Object.fromEntries(LESSONS[2].interaction.controls.map((c: AnyRec) => [c.id, c.note]));
    assert.equal(
      ctl.cards,
      'Six fictional cards: mixer 1.2 A, stage box 0.5 A, two speakers 3.5 A each, subwoofer 6 A, lighting 4 A. Pick A or B with CIRCUIT, then tap a card to put it on that circuit. Tapping a placed card moves it there.',
    );
    assert.equal(ctl.circuit, 'Tap key: A or B, the circuit the next card you tap goes on. Picking A or B does not move any card.');
    const g = GUIDES.l03_distribution.control.join('\n');
    assert.ok(g.includes('CIRCUIT: A or B, the circuit the next card you tap goes on. Picking A or B does not move any card.'));
    assert.ok(!g.includes('also moves the selected card'));
    const page = code(`${GP}pages/Lesson03Page.tsx`);
    assert.doesNotMatch(page, /moves the selected card/);
    assert.match(page, /A: 'A card you tap under EQUIPMENT goes on Circuit A\. Picking a circuit here does not move any card\.'/);
    assert.match(page, /B: 'A card you tap under EQUIPMENT goes on Circuit B\. Picking a circuit here does not move any card\.'/);
    assert.match(page, /blurb: CIRCUIT_BLURB\.A/);
    assert.match(page, /blurb: CIRCUIT_BLURB\.B/);
    assert.match(page, /onSelect: \(id\) => \(bump\(\), setPlacing\(\(p\) => pickCircuit\(p, id === 'B' \? 'B' : 'A'\)\)\)/);
  });
});

describe('5. the code fixes', () => {
  const player = code(`${GP}audio/humPlayer.ts`);
  const start = player.slice(player.indexOf('start: async () => {'), player.indexOf('// Loaded, not sounding yet') >= 0 ? player.indexOf('stop: () => {},') : undefined);
  it('G-C-004: no player is made for a press that is no longer current (the page closed during the gate or the notice)', () => {
    const first = start.indexOf("if (!current()) throw new Error('superseded');");
    const settle = start.indexOf('await settleMode();');
    const clip = start.indexOf('await clipWait.wait(clipFor(');
    const second = start.indexOf("if (!current()) throw new Error('superseded');", clip);
    const make = start.indexOf('ensurePlayer(clip.uri)');
    assert.ok(first >= 0 && first < settle, 'checked before anything is loaded');
    assert.ok(clip > settle && second > clip && second < make, 'checked again after the clip, before the player is made');
    assert.match(player, /\}\)\.catch\(\(\) => \{\s*if \(current\(\)\) setFailed\(true\);\s*return null;\s*\}\);/);
  });
  it('G-C-006: a replay waits for its seek INSIDE the fenced start; play() follows the fence with no seek between', () => {
    assert.match(start, /\} else \{\s*await seekToStart\(p\);\s*\}/);
    assert.doesNotMatch(player, /void p\.seekTo\(0\)/);
    assert.match(player, /const p = fenced\.value;\s*p\.play\(\);/);
    assert.match(player, /await Promise\.race\(\[Promise\.resolve\(p\.seekTo\(0\)\)\.catch\(\(\) => \{\}\), new Promise<void>\(\(r\) => \(t = setTimeout\(r, SEEK_WAIT_MS\)\)\)\]\);/);
  });
  it('G-C-005: closing the page lets the synthesized examples go; the next one is the same samples', () => {
    const a = EX.humExample('mains_hum', 60, 'b');
    const copy = Float32Array.from(a);
    assert.equal(EX.humExample('mains_hum', 60, 'b'), a, 'held while the page is open');
    assert.ok(EX.heldHumExamples() >= 1);
    EX.clearHumExamples();
    assert.equal(EX.heldHumExamples(), 0);
    const b = EX.humExample('mains_hum', 60, 'b');
    assert.notEqual(b, a, 'a new buffer');
    assert.deepEqual(b, copy, 'the same samples (fixed seed)');
    EX.clearHumExamples();
    assert.equal(typeof HUM.dropProgram, 'function');
    assert.match(code(`${GP}audio/humExamples.ts`), /export function clearHumExamples\(\): void \{\s*CACHE\.clear\(\);\s*dropProgram\(EXAMPLE_N\);\s*\}/);
    // … and the player calls it in its close cleanup, after the files are freed.
    const close = player.slice(player.indexOf('aliveRef.current = false;'));
    assert.ok(close.indexOf('clips.clear();') >= 0 && close.indexOf('clearHumExamples();') > close.indexOf('clips.clear();'));
  });
  it('G-C-007: the capstone row says how the capstone counts', () => {
    const s = code(`${GP}GroundingElectricalLabScreen.tsx`);
    assert.match(s, /pageDetail=\{\(i\) => \(i === GROUNDING_PAGES\.length - 1 \? CAPSTONE_LEFT_DETAIL : undefined\)\}/);
    assert.match(s, /CAPSTONE_LEFT_DETAIL = `Counts once you pass it: at least \$\{CAPSTONE_PASS_MIN_CORRECT\} decisions correct and every stop-work decision correct, on the same attempt\.`/);
    assert.match(s, /const HANDS_ON = '[^']*The capstone counts once you pass it\.[^']*';/);
    assert.doesNotMatch(s, /\b\d+\s+of\s+\d+\b/, 'no "N of total"');
    assert.equal(CAPENG.CAPSTONE_PASS_MIN_CORRECT, 12);
    // The capstone is the last page: the highest lesson number in group C.
    assert.match(code(`${GP}pages/groupC.ts`), /\{ num: CAPSTONE_NUM, page: \{ title: CAPSTONE_INTRO\.title/);
    assert.match(s, /\.sort\(\(a, b\) => a\.num - b\.num\)/);
  });
  it('G-C-009: the walk reads the OPEN job once it is solved, so re-opening a solved job counts', () => {
    const p = code(`${GP}pages/Lesson06Page.tsx`);
    assert.match(p, /useWalkState\(\{ noise, mismatch, source, job: jobDone\(job\) \? job : undefined, picks \}\)/);
    assert.doesNotMatch(p, /setSolved|\bsolved\b/);
  });
  it('G-C-011: a route opened on the stage plan opens its card right under the plan; one card, in one place', () => {
    const p = code(`${GP}pages/Lesson09Page.tsx`);
    // The plan and the list say where the card was opened.
    // (Each also counts the tap, so the guide sees a tap on a card that is already open: pass 2, S2-002.)
    assert.match(p, /const openFromPlan = \(id: string\) => \{\s*setOpenedOn\('plan'\);\s*setOpenId\(id\);\s*setOpens\(\(n\) => n \+ 1\);\s*\};/);
    assert.match(p, /const openFromList = \(id: string\) => \{\s*setOpenedOn\('list'\);\s*setOpenId\(id\);\s*setOpens\(\(n\) => n \+ 1\);\s*\};/);
    assert.match(p, /<StagePlanFigure [^>]*onOpen=\{openFromPlan\}/);
    assert.match(p, /<PickCards[\s\S]*?onOpen=\{openFromList\}\s*openElsewhere=\{underPlan\}/);
    assert.match(p, /const underPlan = !!open && openedOn === 'plan';/);
    // Under the plan: the card follows the drawing AND its caption (pass-1 redo, G-CODE-005: the caption stays
    // directly under the drawing it describes), before the list.
    assert.match(p, /afterCaption=\{open && underPlan \? <PickedCard card=\{open\} layout=\{L09_LAYOUT\} answers=\{answers\} onPick=\{pick\} detailsHead=\{detailsHeadFor\(open\.id\)\} footer=\{footer\} \/> : null\}/);
    assert.doesNotMatch(p, /onOpen=\{setOpenId\}/);
    const d = code(`${GP}pages/DecisionCards.tsx`);
    // PickCards never draws the card a page drew: the slot's anchors exist once.
    assert.match(d, /\{open && openElsewhere \? \(\s*<View style=\{styles\.empty\}>\s*<Text style=\{styles\.emptyText\}>\{elsewherePrompt \?\? pickPrompt\}<\/Text>\s*<\/View>\s*\) : open \? \(\s*<PickedCard /);
    assert.match(d, /openElsewhere = false,/);
    assert.equal(d.split('<Anchored ids={[layout.slot, pin]}>').length - 1, 1, 'the open card is drawn by one component');
    // The other pick lessons are unchanged: the card opens under the list.
    for (const f of ['Lesson11Page.tsx', 'Lesson12Page.tsx']) assert.doesNotMatch(code(`${GP}pages/${f}`), /openElsewhere|PickedCard/, f);
  });
  it('G-C-010: a figure label’s box grows with its words when the 9 pt floor raises them', () => {
    const d = code(`${GP}pages/DecisionCards.tsx`);
    assert.match(d, /export const figFont = \(fs: number, k: number\) => Math\.max\(MIN_PT, fs \* k\);/);
    assert.match(d, /export const figLabelGrow = \(fs: number, k: number\) => \(fs > 0 && k > 0 \? figFont\(fs, k\) \/ \(fs \* k\) : 1\);/);
    assert.match(d, /const w = \(l\.w \?\? 120\) \* k \* figLabelGrow\(l\.fs \?\? 10, k\);/);
    // The same arithmetic, here: a 9 pt label at 0.947 keeps its design width; a 10 pt one is not widened.
    const grow = (fs: number, k: number) => Math.max(9, fs * k) / (fs * k);
    assert.ok(Math.abs(108 * 0.947 * grow(9, 0.947) - 108) < 1e-9);
    assert.equal(grow(10, 0.947), 1);
    assert.equal(grow(9, 1.2), 1);
  });
});
